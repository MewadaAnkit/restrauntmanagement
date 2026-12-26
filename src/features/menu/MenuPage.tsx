import { useMemo, useState } from 'react';
import {
  Edit3,
  FolderPlus,
  LayoutGrid,
  List,
  Plus,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { toast } from 'sonner';
import type { FoodType, MenuItem } from '@/types';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { Drawer } from '@/components/ui/drawer';
import { Dialog } from '@/components/ui/dialog';
import { SearchBar } from '@/components/common/SearchBar';
import { FoodImage } from '@/components/common/FoodImage';
import { VegIndicator } from '@/components/common/VegIndicator';
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog';
import { FOOD_IMAGES } from '@/data/foodImages';
import { formatINR, paiseToRupees, rupeesToPaise } from '@/utils/currency';
import { cn } from '@/utils/cn';

const IMAGE_PRESETS = Object.entries(FOOD_IMAGES).map(([key, url]) => ({
  label: key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()),
  url,
}));

export function MenuPage() {
  const categories = useDineDeskStore((s) => s.categories);
  const menuItems = useDineDeskStore((s) => s.menuItems);
  const addMenuItem = useDineDeskStore((s) => s.addMenuItem);
  const updateMenuItem = useDineDeskStore((s) => s.updateMenuItem);
  const deleteMenuItem = useDineDeskStore((s) => s.deleteMenuItem);
  const toggleMenuItemAvailability = useDineDeskStore((s) => s.toggleMenuItemAvailability);
  const addCategory = useDineDeskStore((s) => s.addCategory);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dietFilter, setDietFilter] = useState<'all' | FoodType>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);
  const [catDialogOpen, setCatDialogOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || '');
  const [description, setDescription] = useState('');
  const [priceStr, setPriceStr] = useState('');
  const [type, setType] = useState<FoodType>('veg');
  const [image, setImage] = useState(FOOD_IMAGES.paneerButterMasala);
  const [available, setAvailable] = useState(true);
  const [popular, setPopular] = useState(false);

  const filtered = useMemo(() => {
    return menuItems
      .filter((m) => !m.archived)
      .filter((m) => {
        if (categoryFilter !== 'all' && m.categoryId !== categoryFilter) return false;
        if (dietFilter !== 'all' && m.type !== dietFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            m.name.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [menuItems, categoryFilter, dietFilter, search]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setDescription('');
    setPriceStr('');
    setType('veg');
    setImage(FOOD_IMAGES.paneerButterMasala);
    setAvailable(true);
    setPopular(false);
    setDrawerOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setName(item.name);
    setCategoryId(item.categoryId);
    setDescription(item.description);
    setPriceStr(String(paiseToRupees(item.pricePaise)));
    setType(item.type);
    setImage(item.image);
    setAvailable(item.available);
    setPopular(item.popular);
    setDrawerOpen(true);
  };

  const handleSave = () => {
    const trimmed = name.trim();
    const price = Number(priceStr);
    if (trimmed.length < 2) {
      toast.error('Please enter a food item name');
      return;
    }
    if (!price || price <= 0) {
      toast.error('Please enter a valid selling price');
      return;
    }

    const payload = {
      name: trimmed,
      categoryId,
      description: description.trim() || 'Freshly prepared to order.',
      pricePaise: rupeesToPaise(price),
      image: image.trim() || FOOD_IMAGES.paneerButterMasala,
      type,
      available,
      popular,
    };

    if (editing) {
      updateMenuItem(editing.id, payload);
      toast.success(`${trimmed} updated (historical invoices remain unchanged)`);
    } else {
      addMenuItem(payload);
      toast.success(`${trimmed} added to menu`);
    }
    setDrawerOpen(false);
  };

  const handleAddCategory = () => {
    if (newCatName.trim().length < 2) {
      toast.error('Enter a category name');
      return;
    }
    const created = addCategory(newCatName.trim());
    setNewCatName('');
    setCatDialogOpen(false);
    toast.success(`Category "${created.name}" created`);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-[#172033]">
            Menu Catalogue ({filtered.length} dishes)
          </h2>
          <p className="text-xs text-[#64748B]">
            Toggle stock availability instantly. Price updates apply only to new orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCatDialogOpen(true)}>
            <FolderPlus className="h-4 w-4" />
            Add Category
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            Add Food Item
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search dish name..."
          className="flex-1"
        />
        <Select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="sm:w-48"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          value={dietFilter}
          onChange={(e) => setDietFilter(e.target.value as 'all' | FoodType)}
          className="sm:w-36"
        >
          <option value="all">All Types</option>
          <option value="veg">Veg Only</option>
          <option value="non-veg">Non-Veg Only</option>
        </Select>
        <div className="flex items-center rounded-xl border border-[#E5E7EB] bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer',
              viewMode === 'grid' ? 'bg-orange-50 text-[#EA580C]' : 'text-[#64748B]'
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer',
              viewMode === 'list' ? 'bg-orange-50 text-[#EA580C]' : 'text-[#64748B]'
            )}
          >
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* GRID VIEW */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const cat = categories.find((c) => c.id === item.categoryId)?.name ?? 'Menu';
            return (
              <div
                key={item.id}
                className={cn(
                  'flex flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white transition-shadow hover:shadow-sm',
                  !item.available && 'opacity-75'
                )}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    type={item.type}
                    className="h-full w-full"
                  />
                  <div className="absolute left-2.5 top-2.5">
                    <VegIndicator type={item.type} className="shadow-sm" />
                  </div>
                  {item.popular && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-[#EA580C] px-2 py-0.5 text-[10px] font-bold text-white">
                      Popular
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      {cat}
                    </p>
                    <div className="mt-0.5 flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#172033]">
                        {item.name}
                      </h3>
                      <span className="shrink-0 font-display text-sm font-extrabold text-[#172033] tabular-nums">
                        {formatINR(item.pricePaise)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[#64748B]">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#F1F5F9] pt-3">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.available}
                        onClick={() => {
                          toggleMenuItemAvailability(item.id);
                          toast.info(
                            `${item.name} marked ${item.available ? 'Out of Stock' : 'Available'}`
                          );
                        }}
                        className={cn(
                          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer',
                          item.available ? 'bg-[#16A34A]' : 'bg-slate-300'
                        )}
                      >
                        <span
                          className={cn(
                            'inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform',
                            item.available ? 'translate-x-4.5' : 'translate-x-1'
                          )}
                        />
                      </button>
                      <span className={item.available ? 'text-green-700' : 'text-slate-500'}>
                        {item.available ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </label>
                    <div className="flex items-center gap-1">
                      <Button size="iconSm" variant="ghost" onClick={() => openEdit(item)}>
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="iconSm"
                        variant="ghost"
                        className="text-[#DC2626] hover:bg-red-50"
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#E5E7EB] bg-[#F8F9FB] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Dish</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3">Availability</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {filtered.map((item) => {
                  const cat = categories.find((c) => c.id === item.categoryId)?.name ?? 'Menu';
                  return (
                    <tr key={item.id} className="hover:bg-[#F8F9FB]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <FoodImage
                            src={item.image}
                            alt={item.name}
                            type={item.type}
                            className="h-10 w-10 rounded-lg shrink-0"
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <VegIndicator type={item.type} className="h-3.5 w-3.5" />
                              <span className="font-semibold text-[#172033]">
                                {item.name}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[#64748B]">{cat}</td>
                      <td className="px-4 py-3 text-right font-bold text-[#172033] tabular-nums">
                        {formatINR(item.pricePaise)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleMenuItemAvailability(item.id)}
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-xs font-semibold cursor-pointer',
                            item.available
                              ? 'border-green-200 bg-green-50 text-green-700'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          )}
                        >
                          {item.available ? 'In Stock' : 'Out of Stock'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <Button size="iconSm" variant="outline" onClick={() => openEdit(item)}>
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="iconSm"
                            variant="outline"
                            className="text-[#DC2626] hover:bg-red-50"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Item Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editing ? 'Edit Food Item' : 'Add New Food Item'}
        subtitle="Changes sync instantly with the POS ordering screen"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              <UtensilsCrossed className="h-4 w-4" />
              {editing ? 'Save Changes' : 'Add Item'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Food Name *
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Paneer Tikka Masala"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Category *
              </label>
              <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Price (₹) *
              </label>
              <Input
                type="number"
                min={1}
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder="280"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Description
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short appetizing description for staff and guests..."
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
              Food Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['veg', 'non-veg'] as FoodType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    'flex h-11 items-center justify-center gap-2 rounded-xl border text-sm font-semibold cursor-pointer',
                    type === t
                      ? t === 'veg'
                        ? 'border-green-600 bg-green-50 text-green-700'
                        : 'border-red-600 bg-red-50 text-red-700'
                      : 'border-[#E5E7EB] bg-white text-[#475569]'
                  )}
                >
                  <VegIndicator type={t} />
                  {t === 'veg' ? 'Vegetarian' : 'Non-Vegetarian'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Food Image Preset
            </label>
            <Select value={image} onChange={(e) => setImage(e.target.value)}>
              {IMAGE_PRESETS.map((p) => (
                <option key={p.label} value={p.url}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#172033] cursor-pointer">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => setAvailable(e.target.checked)}
                className="h-4 w-4 accent-[#16A34A]"
              />
              Available in POS
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#172033] cursor-pointer">
              <input
                type="checkbox"
                checked={popular}
                onChange={(e) => setPopular(e.target.checked)}
                className="h-4 w-4 accent-[#EA580C]"
              />
              Mark as Popular
            </label>
          </div>
        </div>
      </Drawer>

      {/* Add Category Dialog */}
      <Dialog
        open={catDialogOpen}
        onClose={() => setCatDialogOpen(false)}
        title="Create Menu Category"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <Input
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="e.g. Tandoor Specials"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setCatDialogOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleAddCategory}>
              Create Category
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Archive Food Item?"
        description={`"${deleteTarget?.name}" will be removed from the POS menu. Historical invoices will remain intact.`}
        confirmLabel="Archive Item"
        danger
        onConfirm={() => {
          if (deleteTarget) {
            deleteMenuItem(deleteTarget.id);
            toast.success(`${deleteTarget.name} archived`);
          }
        }}
      />
    </div>
  );
}
