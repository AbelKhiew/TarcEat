import { useState } from 'react';
import type { UpdateCartLineInput } from '@/shared/types';

export default function CartLineEditor({ itemName, line, update, remove, disabled }: {
  itemName: string;
  line: UpdateCartLineInput;
  update: (line: UpdateCartLineInput) => void;
  remove: () => void;
  disabled: boolean;
}) {
  const [typedRemark, setTypedRemark] = useState(line.note);
  const remark = typedRemark.trim() === line.note.trim() ? typedRemark : line.note;

  return <div className="cart-line-controls">
    <div>
      <span>Quantity</span>
      <div className="quantity-stepper" role="group" aria-label={`Quantity for ${itemName}`}>
        <button type="button" className="button button-secondary" aria-label={`Decrease quantity for ${itemName}`}
          disabled={line.quantity <= 1} onClick={() => update({ ...line, note: remark, quantity: line.quantity - 1 })}>−</button>
        <output aria-live="polite">{line.quantity}</output>
        <button type="button" className="button button-secondary" aria-label={`Increase quantity for ${itemName}`}
          disabled={line.quantity >= 99} onClick={() => update({ ...line, note: remark, quantity: line.quantity + 1 })}>+</button>
      </div>
    </div>
    <label>Remark <input className="field" value={remark} maxLength={250}
      onChange={event => {
        setTypedRemark(event.target.value);
        update({ ...line, note: event.target.value });
      }} /></label>
    <button type="button" className="button button-secondary" disabled={disabled} onClick={remove}>Remove</button>
  </div>;
}
