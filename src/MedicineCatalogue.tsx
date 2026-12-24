
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

type Medicine = {
  id: string;
  medicine_name: string;
  generic_name: string | null;
  strength: string | null;
  dosage_form: string | null;
  manufacturer: string | null;
};

type Props = {
  facilityId: string;
};

export default function MedicineCatalogue({ facilityId }: Props) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    medicine_name: '',
    generic_name: '',
    strength: '',
    dosage_form: '',
    manufacturer: '',
    category: '',
    unit_of_measure: 'tablets',
  });

  async function loadMedicines() {
    setLoading(true);
    setError('');

    const { data: inventory, error: inventoryError } = await supabase
      .from('inventory')
      .select('medicine_id')
      .eq('facility_id', facilityId);

    if (inventoryError) {
      setError(inventoryError.message);
      setLoading(false);
      return;
    }

    const ids = (inventory || []).map((item) => item.medicine_id);

    if (ids.length === 0) {
      setMedicines([]);
      setLoading(false);
      return;
    }

    const { data, error: medicineError } = await supabase
      .from('medicines')
      .select('id, medicine_name, generic_name, strength, dosage_form, manufacturer')
      .in('id', ids)
      .order('medicine_name');

    if (medicineError) {
      setError(medicineError.message);
    } else {
      setMedicines(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (facilityId) {
      loadMedicines();
    }
  }, [facilityId]);

  async function addMedicine(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    const { data: medicine, error: medicineError } = await supabase
      .from('medicines')
      .insert({
        medicine_name: form.medicine_name.trim(),
        generic_name: form.generic_name.trim() || null,
        strength: form.strength.trim() || null,
        dosage_form: form.dosage_form.trim() || null,
        manufacturer: form.manufacturer.trim() || null,
        category: form.category.trim() || null,
        unit_of_measure: form.unit_of_measure,
      })
      .select('id')
      .single();

    if (medicineError) {
      setError(medicineError.message);
      setSaving(false);
      return;
    }

    const { error: inventoryError } = await supabase
      .from('inventory')
      .insert({
        facility_id: facilityId,
        medicine_id: medicine.id,
        reorder_level: 10,
        safety_stock: 5,
        target_stock: 30,
      });

    if (inventoryError) {
      setError(
        'The medicine was saved in the catalogue, but could not be linked to this facility: ' +
        inventoryError.message
      );
      setSaving(false);
      return;
    }

    setForm({
      medicine_name: '',
      generic_name: '',
      strength: '',
      dosage_form: '',
      manufacturer: '',
      category: '',
      unit_of_measure: 'tablets',
    });

    setMessage('Medicine successfully added to your facility.');
    await loadMedicines();
    setSaving(false);
  }

  return (
    <main style={styles.container}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>MEDPULSE MANAGEMENT</p>
          <h1 style={styles.heading}>Medicine Catalogue</h1>
          <p style={styles.subtitle}>
            Manage the medicines registered at your healthcare facility.
          </p>
        </div>
      </header>

      <section style={styles.panel}>
        <h2 style={styles.sectionTitle}>Add a new medicine</h2>

        <form onSubmit={addMedicine} style={styles.form}>
          <label style={styles.label}>
            Medicine name *
            <input
              style={styles.input}
              required
              value={form.medicine_name}
              onChange={(e) =>
                setForm({ ...form, medicine_name: e.target.value })
              }
              placeholder="e.g. Paracetamol"
            />
          </label>

          <label style={styles.label}>
            Generic name
            <input
              style={styles.input}
              value={form.generic_name}
              onChange={(e) =>
                setForm({ ...form, generic_name: e.target.value })
              }
              placeholder="e.g. Paracetamol"
            />
          </label>

          <label style={styles.label}>
            Strength
            <input
              style={styles.input}
              value={form.strength}
              onChange={(e) =>
                setForm({ ...form, strength: e.target.value })
              }
              placeholder="e.g. 500 mg"
            />
          </label>

          <label style={styles.label}>
            Dosage form
            <input
              style={styles.input}
              value={form.dosage_form}
              onChange={(e) =>
                setForm({ ...form, dosage_form: e.target.value })
              }
              placeholder="e.g. Tablet, Syrup, Injection"
            />
          </label>

          <label style={styles.label}>
            Manufacturer
            <input
              style={styles.input}
              value={form.manufacturer}
              onChange={(e) =>
                setForm({ ...form, manufacturer: e.target.value })
              }
              placeholder="Manufacturer name"
            />
          </label>

          <label style={styles.label}>
            Category
            <input
              style={styles.input}
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value })
              }
              placeholder="e.g. Pain relief"
            />
          </label>

          <label style={styles.label}>
            Unit of measure *
            <select
              style={styles.input}
              value={form.unit_of_measure}
              onChange={(e) =>
                setForm({ ...form, unit_of_measure: e.target.value })
              }
            >
              <option value="tablets">Tablets</option>
              <option value="capsules">Capsules</option>
              <option value="bottles">Bottles</option>
              <option value="vials">Vials</option>
              <option value="injections">Injections</option>
              <option value="units">Units</option>
              <option value="strips">Strips</option>
              <option value="packs">Packs</option>
            </select>
          </label>

          <button style={styles.button} disabled={saving}>
            {saving ? 'Saving medicine...' : 'Add medicine'}
          </button>
        </form>

        {message && <p style={styles.success}>{message}</p>}
        {error && <p style={styles.error}>{error}</p>}
      </section>

      <section style={styles.panel}>
        <h2 style={styles.sectionTitle}>Registered medicines</h2>

        {loading ? (
          <p>Loading medicines...</p>
        ) : medicines.length === 0 ? (
          <p style={styles.empty}>
            No medicines have been added to this facility yet.
          </p>
        ) : (
          <div style={styles.list}>
            {medicines.map((medicine) => (
              <article key={medicine.id} style={styles.medicine}>
                <div>
                  <strong>{medicine.medicine_name}</strong>
                  <p style={styles.detail}>
                    {[
                      medicine.generic_name,
                      medicine.strength,
                      medicine.dosage_form,
                      medicine.manufacturer,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'No additional details'}
                  </p>
                </div>
                <span style={styles.status}>Catalogue</span>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '32px 20px',
    color: '#173b46',
    fontFamily: 'Arial, sans-serif',
  },
  header: { marginBottom: '25px' },
  eyebrow: {
    color: '#078b83',
    fontSize: '12px',
    fontWeight: 800,
    letterSpacing: '2px',
  },
  heading: { fontSize: '30px', margin: '8px 0', color: '#123b46' },
  subtitle: { color: '#526b73', lineHeight: 1.5 },
  panel: {
    background: '#ffffff',
    border: '1px solid #dce8e9',
    borderRadius: '14px',
    padding: '24px',
    marginBottom: '22px',
    boxShadow: '0 4px 15px rgba(20, 60, 70, 0.05)',
  },
  sectionTitle: { fontSize: '19px', marginTop: 0, color: '#123b46' },
  form: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '17px',
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '7px',
    fontSize: '13px',
    fontWeight: 700,
    color: '#294c55',
  },
  input: {
    padding: '12px',
    border: '1px solid #cbdadb',
    borderRadius: '8px',
    fontSize: '14px',
    color: '#173b46',
    background: '#ffffff',
    width: '100%',
    boxSizing: 'border-box',
  },
  button: {
    background: '#087f79',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    padding: '13px 18px',
    fontWeight: 700,
    cursor: 'pointer',
    alignSelf: 'end',
  },
  success: { color: '#087b50', fontWeight: 700 },
  error: { color: '#b42318', fontWeight: 600, overflowWrap: 'anywhere' },
  empty: { color: '#647b82', padding: '12px 0' },
  list: { display: 'grid', gap: '12px' },
  medicine: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    border: '1px solid #e0ebec',
    borderRadius: '9px',
    padding: '14px',
  },
  detail: { color: '#62777d', fontSize: '13px', marginBottom: 0 },
  status: {
    color: '#087f79',
    background: '#e7f5f2',
    borderRadius: '20px',
    padding: '6px 10px',
    fontSize: '11px',
    whiteSpace: 'nowrap',
  },
};
