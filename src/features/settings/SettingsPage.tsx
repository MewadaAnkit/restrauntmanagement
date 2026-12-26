import { useState } from 'react';
import { Plus, RotateCcw, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { DiningArea, TableShape } from '@/types';
import { useDineDeskStore } from '@/stores/useDineDeskStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/input';
import { ConfirmationDialog } from '@/components/common/ConfirmationDialog';

export function SettingsPage() {
  const settings = useDineDeskStore((s) => s.settings);
  const tables = useDineDeskStore((s) => s.tables);
  const updateSettings = useDineDeskStore((s) => s.updateSettings);
  const addTable = useDineDeskStore((s) => s.addTable);
  const deleteTable = useDineDeskStore((s) => s.deleteTable);
  const resetDemoData = useDineDeskStore((s) => s.resetDemoData);

  const [form, setForm] = useState(settings);
  const [newTblNumber, setNewTblNumber] = useState('');
  const [newTblArea, setNewTblArea] = useState<DiningArea>('Main Hall');
  const [newTblCap, setNewTblCap] = useState(4);
  const [newTblShape, setNewTblShape] = useState<TableShape>('square');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveSettings = () => {
    updateSettings(form);
    toast.success('Restaurant settings saved');
  };

  const handleAddTable = () => {
    const num = newTblNumber.trim().toUpperCase();
    if (!num) {
      toast.error('Enter a table number (e.g. T9)');
      return;
    }
    if (tables.some((t) => t.number.toUpperCase() === num)) {
      toast.error(`Table ${num} already exists`);
      return;
    }
    addTable({
      number: num,
      name: `Table ${num}`,
      area: newTblArea,
      capacity: Number(newTblCap),
      shape: newTblShape,
    });
    setNewTblNumber('');
    toast.success(`Table ${num} added to ${newTblArea}`);
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-6">
      {/* Restaurant Profile */}
      <Card>
        <CardHeader>
          <CardTitle>Restaurant Profile & Branding</CardTitle>
          <p className="text-xs text-[#64748B]">
            Customize these details to match any restaurant during client demos.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Restaurant Name
              </label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Short Logo Text
              </label>
              <Input
                value={form.logoText}
                maxLength={4}
                onChange={(e) => setForm({ ...form, logoText: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Address
              </label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                City & State
              </label>
              <Input
                value={form.cityState}
                onChange={(e) => setForm({ ...form, cityState: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Contact Number
              </label>
              <Input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                GST Number (Demo)
              </label>
              <Input
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Default Reservation Duration (min)
              </label>
              <Select
                value={String(form.defaultReservationDuration)}
                onChange={(e) =>
                  setForm({ ...form, defaultReservationDuration: Number(e.target.value) })
                }
              >
                <option value="60">60 minutes</option>
                <option value="90">90 minutes</option>
                <option value="120">120 minutes</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                CGST Rate (%)
              </label>
              <Input
                type="number"
                step="0.5"
                value={form.cgstRate}
                onChange={(e) => setForm({ ...form, cgstRate: Number(e.target.value) || 0 })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                SGST Rate (%)
              </label>
              <Input
                type="number"
                step="0.5"
                value={form.sgstRate}
                onChange={(e) => setForm({ ...form, sgstRate: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Thermal Receipt Footer Message
              </label>
              <Textarea
                value={form.receiptFooter}
                onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={handleSaveSettings}>
              <Save className="h-4 w-4" />
              Save Settings
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Table Configuration ({tables.length} Tables)</CardTitle>
          <p className="text-xs text-[#64748B]">
            Add new tables to your visual restaurant floor plan or remove unused ones.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
            <Input
              value={newTblNumber}
              onChange={(e) => setNewTblNumber(e.target.value)}
              placeholder="No. (e.g. T9)"
            />
            <Select
              value={newTblArea}
              onChange={(e) => setNewTblArea(e.target.value as DiningArea)}
            >
              <option value="Main Hall">Main Hall</option>
              <option value="AC Section">AC Section</option>
              <option value="Outdoor">Outdoor</option>
              <option value="Private Dining">Private Dining</option>
            </Select>
            <Select
              value={String(newTblCap)}
              onChange={(e) => setNewTblCap(Number(e.target.value))}
            >
              <option value="2">2 Seats</option>
              <option value="4">4 Seats</option>
              <option value="6">6 Seats</option>
              <option value="8">8 Seats</option>
            </Select>
            <Select
              value={newTblShape}
              onChange={(e) => setNewTblShape(e.target.value as TableShape)}
            >
              <option value="square">Square</option>
              <option value="round">Round</option>
              <option value="rectangular">Rectangular</option>
            </Select>
            <Button onClick={handleAddTable} className="col-span-2 sm:col-span-1">
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {tables.map((t) => (
              <div
                key={t.id}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-[#F8F9FB] px-3 py-1.5 text-xs"
              >
                <span className="font-bold text-[#172033]">{t.number}</span>
                <span className="text-[#64748B]">
                  {t.area} · {t.capacity}p
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const res = deleteTable(t.id);
                    if (res.ok) toast.success(`Removed ${t.number}`);
                    else toast.error(res.error);
                  }}
                  title="Remove table"
                  className="text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Reset Demo Data */}
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle className="text-[#DC2626]">Reset Demo Data</CardTitle>
          <p className="text-xs text-[#64748B]">
            Restore all tables, menu items, reservations, and 100+ historical orders back to
            their original clean demonstration state.
          </p>
        </CardHeader>
        <CardContent>
          <Button variant="danger" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </Button>
        </CardContent>
      </Card>

      <ConfirmationDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset All Demo Data?"
        description="This will clear any changes stored in localStorage and restore The Spice Garden's original seeded tables, orders, reservations, and menu."
        confirmLabel="Yes, Reset Data"
        danger
        onConfirm={() => {
          resetDemoData();
          toast.success('Demo data restored to original state');
          window.location.reload();
        }}
      />
    </div>
  );
}
