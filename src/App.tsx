
import { useEffect, useState } from 'react';
import type { FormEvent, CSSProperties } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import MedicineCatalogue from './MedicineCatalogue';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [isLogin, setIsLogin] = useState(true);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const [facilityName, setFacilityName] = useState('');
  const [facilityType, setFacilityType] = useState('hospital');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [facilityMessage, setFacilityMessage] = useState('');
  const [facilityLoading, setFacilityLoading] = useState(false);
  const [facilityId, setFacilityId] = useState('');
  const [facilityChecking, setFacilityChecking] = useState(false);

  // Load the user's login session
  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (mounted) {
        if (error) {
          setMessage(error.message);
        }
        setSession(data.session);
        setChecking(false);
      }
    }

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setChecking(false);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Automatically find the facility already registered by this user
  useEffect(() => {
    if (!session) {
      setFacilityId('');
      setFacilityChecking(false);
      return;
    }

    let active = true;

    async function loadFacility() {
      setFacilityChecking(true);
      setFacilityMessage('');

      const { data, error } = await supabase
        .from('facility_members')
        .select('facility_id')
        .eq('user_id', session!.user.id)
        .limit(1)
        .maybeSingle();

      if (!active) return;

      if (error) {
        setFacilityId('');
        setFacilityMessage(
          'Unable to load your existing facility: ' + error.message
        );
      } else if (data?.facility_id) {
        setFacilityId(data.facility_id);
        setFacilityMessage(
          'Your existing healthcare facility has been loaded successfully.'
        );
      } else {
        setFacilityId('');
      }

      setFacilityChecking(false);
    }

    loadFacility();

    return () => {
      active = false;
    };
  }, [session]);

  // Login and account registration
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
          },
        });

        if (error) throw error;

        setMessage(
          'Registration successful! Please check your email to confirm your account.'
        );
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Something went wrong.'
      );
    } finally {
      setLoading(false);
    }
  }

  // Register a new healthcare facility
  async function handleFacilitySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFacilityLoading(true);
    setFacilityMessage('');

    try {
      const { data, error } = await supabase.rpc(
        'create_healthcare_facility',
        {
          p_facility_name: facilityName.trim(),
          p_facility_type: facilityType,
          p_address: address.trim() || null,
          p_city: city.trim() || null,
          p_state: state.trim() || null,
          p_pincode: pincode.trim() || null,
          p_contact_number: contactNumber.trim() || null,
        }
      );

      if (error) throw error;

      setFacilityId(data);
      setFacilityMessage(
        'Healthcare facility registered successfully! You are its owner.'
      );

      setFacilityName('');
      setFacilityType('hospital');
      setAddress('');
      setCity('');
      setState('');
      setPincode('');
      setContactNumber('');
    } catch (error) {
      setFacilityMessage(
        error instanceof Error
          ? error.message
          : 'Unable to register facility. Please try again.'
      );
    } finally {
      setFacilityLoading(false);
    }
  }

  // Log out
  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      setFacilityId('');
      setFacilityMessage('');
    }
  }

  if (checking) {
    return (
      <main style={styles.page}>
        <h2 style={styles.heading}>Loading MedPulse...</h2>
      </main>
    );
  }

  // Logged-in dashboard
  if (session) {
    return (
      <main style={styles.dashboard}>
        <header style={styles.header}>
          <div>
            <h1 style={styles.brand}>MedPulse</h1>
            <p style={styles.tagline}>
              Smarter medicine. Stronger healthcare.
            </p>
          </div>

          <button style={styles.logout} onClick={handleLogout}>
            Log out
          </button>
        </header>

        <section style={styles.welcome}>
          <h2 style={styles.heading}>Welcome to MedPulse!</h2>
          <p style={styles.bodyText}>
            You are successfully logged in.
          </p>
          <p style={styles.bodyText}>
            Account: {session.user.email}
          </p>
        </section>

        {facilityChecking && (
          <section style={styles.formCard}>
            <h2 style={styles.sectionTitle}>
              Loading your healthcare facility...
            </h2>
            <p style={styles.bodyText}>
              Please wait while MedPulse retrieves your existing facility.
            </p>
          </section>
        )}

        {!facilityChecking && !facilityId && (
          <section style={styles.formCard}>
            <h2 style={styles.sectionTitle}>
              Register Your Healthcare Facility
            </h2>

            <p style={styles.bodyText}>
              Create a workspace for your hospital, clinic, pharmacy or
              healthcare centre.
            </p>

            <form onSubmit={handleFacilitySubmit}>
              <label style={styles.label}>
                Facility name *
                <input
                  style={styles.input}
                  value={facilityName}
                  onChange={(e) => setFacilityName(e.target.value)}
                  placeholder="Enter facility name"
                  required
                />
              </label>

              <label style={styles.label}>
                Facility type *
                <select
                  style={styles.input}
                  value={facilityType}
                  onChange={(e) => setFacilityType(e.target.value)}
                  required
                >
                  <option value="hospital">Hospital</option>
                  <option value="clinic">Clinic</option>
                  <option value="pharmacy">Pharmacy / Medical Store</option>
                  <option value="primary_health_centre">
                    Primary Health Centre
                  </option>
                  <option value="government_health_centre">
                    Government Health Centre
                  </option>
                  <option value="other">Other</option>
                </select>
              </label>

              <label style={styles.label}>
                Address
                <input
                  style={styles.input}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address"
                />
              </label>

              <div style={styles.twoColumns}>
                <label style={styles.label}>
                  City
                  <input
                    style={styles.input}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                  />
                </label>

                <label style={styles.label}>
                  State
                  <input
                    style={styles.input}
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="State"
                  />
                </label>
              </div>

              <div style={styles.twoColumns}>
                <label style={styles.label}>
                  PIN code
                  <input
                    style={styles.input}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="PIN code"
                    inputMode="numeric"
                  />
                </label>

                <label style={styles.label}>
                  Contact number
                  <input
                    style={styles.input}
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    placeholder="Contact number"
                    type="tel"
                  />
                </label>
              </div>

              <button
                type="submit"
                style={styles.submit}
                disabled={facilityLoading}
              >
                {facilityLoading
                  ? 'Registering facility...'
                  : 'Register Facility'}
              </button>
            </form>

            {facilityMessage && (
              <div style={styles.message} role="status">
                {facilityMessage}
              </div>
            )}
          </section>
        )}

        {facilityId && (
          <>
            <section style={styles.formCard}>
              <h2 style={styles.sectionTitle}>
                Your Healthcare Facility
              </h2>
              <p style={styles.bodyText}>
                Your existing facility is connected to MedPulse.
              </p>
              {facilityMessage && (
                <p style={styles.message} role="status">
                  {facilityMessage}
                </p>
              )}
            </section>

            <MedicineCatalogue facilityId={facilityId} />
          </>
        )}

        {!facilityChecking && facilityMessage.startsWith(
          'Unable to load your existing facility:'
        ) && (
          <section style={styles.formCard}>
            <p style={styles.message} role="alert">
              {facilityMessage}
            </p>
          </section>
        )}

        <h2 style={styles.sectionTitle}>
          Healthcare Inventory Overview
        </h2>

        <section style={styles.grid}>
          <article style={styles.card}>
            <h3 style={styles.cardTitle}>Medicine Inventory</h3>
            <p style={styles.bodyText}>
              Manage medicines and available stock.
            </p>
            <span style={styles.comingSoon}>
              {facilityId ? 'Catalogue available above' : 'Facility required'}
            </span>
          </article>

          <article style={styles.card}>
            <h3 style={styles.cardTitle}>Expiry Tracking</h3>
            <p style={styles.bodyText}>
              Monitor medicine batches and expiry dates.
            </p>
            <span style={styles.comingSoon}>Coming next</span>
          </article>

          <article style={styles.card}>
            <h3 style={styles.cardTitle}>Stock Alerts</h3>
            <p style={styles.bodyText}>
              Identify low-stock and stockout risks.
            </p>
            <span style={styles.comingSoon}>Coming next</span>
          </article>

          <article style={styles.card}>
            <h3 style={styles.cardTitle}>Demand Forecasting</h3>
            <p style={styles.bodyText}>
              Plan future medicine requirements.
            </p>
            <span style={styles.comingSoon}>Coming next</span>
          </article>
        </section>
      </main>
    );
  }

  // Login and registration page
  return (
    <main style={styles.page}>
      <section style={styles.loginCard}>
        <div style={styles.logo}>M</div>

        <h1 style={styles.brandLogin}>MedPulse</h1>

        <p style={styles.taglineLogin}>
          Smarter medicine. Stronger healthcare.
        </p>

        <div style={styles.tabs}>
          <button
            type="button"
            style={isLogin ? styles.activeTab : styles.tab}
            onClick={() => {
              setIsLogin(true);
              setMessage('');
            }}
          >
            Login
          </button>

          <button
            type="button"
            style={!isLogin ? styles.activeTab : styles.tab}
            onClick={() => {
              setIsLogin(false);
              setMessage('');
            }}
          >
            Register
          </button>
        </div>

        <h2 style={styles.heading}>
          {isLogin ? 'Welcome back' : 'Create your account'}
        </h2>

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <label style={styles.label}>
              Full name
              <input
                style={styles.input}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </label>
          )}

          <label style={styles.label}>
            Email address
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label style={styles.label}>
            Password
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              minLength={6}
              required
            />
          </label>

          <button
            style={styles.submit}
            type="submit"
            disabled={loading}
          >
            {loading
              ? 'Please wait...'
              : isLogin
                ? 'Login to MedPulse'
                : 'Create account'}
          </button>
        </form>

        {message && (
          <p style={styles.message} role="status">
            {message}
          </p>
        )}

        <p style={styles.footer}>
          Healthcare inventory intelligence platform
        </p>
      </section>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    background: '#effaf8',
    padding: '24px',
    fontFamily: 'Arial, sans-serif',
    color: '#123b46',
  },
  loginCard: {
    width: '100%',
    maxWidth: '430px',
    background: '#ffffff',
    padding: '38px',
    borderRadius: '18px',
    boxShadow: '0 12px 40px rgba(15,70,70,0.09)',
    boxSizing: 'border-box',
  },
  logo: {
    width: '48px',
    height: '48px',
    borderRadius: '14px',
    background: '#087f73',
    color: '#ffffff',
    display: 'grid',
    placeItems: 'center',
    fontSize: '25px',
    fontWeight: 800,
    margin: '0 auto',
  },
  brand: {
    color: '#123b46',
    fontSize: '30px',
    fontWeight: 800,
    margin: 0,
  },
  brandLogin: {
    textAlign: 'center',
    color: '#123b46',
    fontSize: '30px',
    fontWeight: 800,
    marginBottom: '5px',
  },
  tagline: {
    color: '#345454',
    fontSize: '13px',
  },
  taglineLogin: {
    textAlign: 'center',
    color: '#345454',
    fontSize: '13px',
    fontWeight: 500,
  },
  tabs: {
    display: 'flex',
    margin: '28px 0',
    background: '#e5f1ef',
    borderRadius: '9px',
    padding: '4px',
  },
  tab: {
    flex: 1,
    padding: '12px',
    border: 'none',
    background: 'transparent',
    cursor: 'pointer',
    color: '#244b4b',
    fontWeight: 700,
    fontSize: '14px',
  },
  activeTab: {
    flex: 1,
    padding: '12px',
    border: 'none',
    borderRadius: '7px',
    background: '#087f73',
    color: '#ffffff',
    cursor: 'pointer',
    fontWeight: 700,
    fontSize: '14px',
  },
  heading: {
    color: '#123b46',
    fontSize: '23px',
    fontWeight: 800,
    marginBottom: '22px',
  },
  label: {
    display: 'block',
    color: '#244b4b',
    fontSize: '14px',
    fontWeight: 700,
    marginBottom: '16px',
    flex: 1,
    minWidth: 0,
  },
  input: {
    display: 'block',
    boxSizing: 'border-box',
    width: '100%',
    padding: '13px',
    marginTop: '7px',
    border: '1px solid #b8ceca',
    borderRadius: '8px',
    fontSize: '14px',
    color: '#123b46',
    background: '#ffffff',
  },
  submit: {
    width: '100%',
    padding: '14px',
    background: '#087f73',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 800,
    fontSize: '15px',
    cursor: 'pointer',
    marginTop: '8px',
  },
  message: {
    padding: '12px',
    background: '#e5f5f0',
    borderRadius: '8px',
    color: '#075c50',
    fontSize: '14px',
    fontWeight: 700,
    overflowWrap: 'anywhere',
  },
  footer: {
    textAlign: 'center',
    color: '#345454',
    fontSize: '12px',
    fontWeight: 500,
    marginTop: '25px',
  },
  dashboard: {
    minHeight: '100vh',
    background: '#effaf8',
    fontFamily: 'Arial, sans-serif',
    color: '#123b46',
    padding: '24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    maxWidth: '1100px',
    margin: '0 auto',
  },
  logout: {
    padding: '10px 20px',
    background: '#087f73',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 700,
  },
  welcome: {
    maxWidth: '1100px',
    margin: '30px auto',
    padding: '25px',
    background: '#ffffff',
    borderRadius: '14px',
  },
  formCard: {
    maxWidth: '1100px',
    margin: '25px auto',
    padding: '28px',
    background: '#ffffff',
    borderRadius: '14px',
    boxShadow: '0 4px 15px rgba(15,70,70,0.05)',
  },
  twoColumns: {
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
  },
  bodyText: {
    color: '#244b4b',
    fontSize: '15px',
    fontWeight: 500,
    lineHeight: 1.6,
  },
  sectionTitle: {
    color: '#123b46',
    fontSize: '22px',
    fontWeight: 800,
    marginBottom: '18px',
  },
  grid: {
    maxWidth: '1100px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '18px',
  },
  card: {
    background: '#ffffff',
    padding: '22px',
    borderRadius: '14px',
    boxShadow: '0 4px 15px rgba(15,70,70,0.05)',
  },
  cardTitle: {
    color: '#123b46',
    fontSize: '18px',
    fontWeight: 800,
  },
  comingSoon: {
    display: 'inline-block',
    color: '#075c50',
    background: '#e5f5f0',
    padding: '6px 10px',
    borderRadius: '6px',
    fontWeight: 700,
    fontSize: '12px',
  },
};

export default App;
