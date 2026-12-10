'use client';

import { useState, type FormEvent } from 'react';
import type { Category, MenuItem, MenuItemInput } from '@/shared/types';
import MenuImageField from './MenuImageField';

export default function MenuItemForm({ item, categories, busy, save, cancel }: {
  item: MenuItem | null;
  categories: Category[];
  busy: boolean;
  save: (input: MenuItemInput) => Promise<boolean>;
  cancel: () => void;
}) {
  const [formError, setFormError] = useState('');
  const isEdit = Boolean(item);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setFormError('');
    const form = event.currentTarget;
    const data = new FormData(form);
    const price = Number(data.get('price'));
    const imageUrl = String(data.get('imageUrl') ?? '').trim() || null;
    if (!isEdit && !imageUrl) {
      setFormError('Please upload a food image.');
      return;
    }
    const saved = await save({
      name: String(data.get('name') ?? ''),
      categoryId: String(data.get('categoryId') ?? ''),
      description: String(data.get('description') ?? ''),
      priceSen: Math.round(price * 100),
      imageUrl,
      isAvailable: item ? item.isAvailable : data.has('isAvailable'),
    });
    if (saved && !item) form.reset();
  }

  return (
    <form className="panel stack" onSubmit={submit}>
      <h2>{isEdit ? 'Edit Menu Item' : 'Add New Item'}</h2>
      {formError && <p role="alert" className="notice notice-error">{formError}</p>}
      <label>
        Name <span className="required-mark">*</span>
        <input
          className="field"
          name="name"
          defaultValue={item?.name}
          placeholder="e.g. Chicken Rice"
          required
          maxLength={120}
        />
      </label>
      <label>
        Category <span className="required-mark">*</span>
        <select className="field" name="categoryId" defaultValue={item?.categoryId ?? ''} required>
          <option value="" disabled>Select category</option>
          {categories.map(category => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
      </label>
      <label>
        Description
        <textarea
          className="field"
          name="description"
          defaultValue={item?.description}
          placeholder="e.g. Hainanese chicken rice ..."
          maxLength={1000}
        />
      </label>
      <label>
        Price (RM) <span className="required-mark">*</span>
        <input
          className="field"
          name="price"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          placeholder="e.g. 18.00"
          defaultValue={item ? (item.priceSen / 100).toFixed(2) : ''}
          required
        />
      </label>
      <MenuImageField imageUrl={item?.imageUrl ?? ''} required={!isEdit} />
      {!isEdit && (
        <label>
          <input name="isAvailable" type="checkbox" defaultChecked /> Available
        </label>
      )}
      <div className="actions-row">
        <button className="button" disabled={busy}>
          {isEdit ? 'Save item' : 'Add item'}
        </button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
