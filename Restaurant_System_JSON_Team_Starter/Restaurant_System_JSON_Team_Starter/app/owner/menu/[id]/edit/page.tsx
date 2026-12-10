import MenuItemEditor from '@/member-3/module-2-catalog/screens/MenuItemEditor';

export default async function EditMenuItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="page">
      <MenuItemEditor itemId={id} />
    </main>
  );
}
