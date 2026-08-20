import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Phone, Mail, MapPin } from 'lucide-react';
import { api, RestaurantSettings } from '../services/api';

const FAQS = [
  { q: 'What are your delivery hours?', a: 'We deliver during our restaurant operating hours. Check the banner on our homepage for current status.' },
  { q: 'How long does delivery take?', a: 'Typical delivery time is 30-45 minutes depending on your location and order volume.' },
  { q: 'Can I customize my sandwich?', a: 'Yes! Each product page lets you choose bread, fillings, sauces and more.' },
  { q: 'What payment methods do you accept?', a: 'We accept Cash on Delivery and online payments via UPI, cards and net banking.' },
  { q: 'How do I track my order?', a: 'Go to My Orders and tap on any active order to see real-time status updates.' },
  { q: 'Can I cancel my order?', a: 'Orders can be cancelled before they enter preparation. Contact us for assistance.' },
];

export default function Support() {
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.settings.get()
      .then((res) => setSettings(res.settings))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }

  return (
    <div className="container page">
      <h1 className="page-title">Help & Support</h1>
      <p className="page-subtitle">We're here to help</p>

      {error && <div className="alert alert-error">{error}</div>}

      {settings && (
        <div className="card" style={{ marginBottom: 32 }}>
          <div className="card-header">Contact Us</div>
          <div className="card-body">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Phone size={20} color="var(--primary)" />
                <div>
                  <div style={{ fontWeight: 600 }}>Phone</div>
                  <a href={`tel:${settings.phone}`}>{settings.phone}</a>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Mail size={20} color="var(--primary)" />
                <div>
                  <div style={{ fontWeight: 600 }}>Email</div>
                  <a href={`mailto:${settings.email}`}>{settings.email}</a>
                </div>
              </div>
              {'address' in settings && (settings as RestaurantSettings & { address?: string }).address && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <MapPin size={20} color="var(--primary)" />
                  <div>
                    <div style={{ fontWeight: 600 }}>Address</div>
                    <div>{(settings as RestaurantSettings & { address?: string }).address}</div>
                  </div>
                </div>
              )}
              {settings.description && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{settings.description}</p>
              )}
              <div className={`alert ${settings.isOpen ? 'alert-success' : 'alert-info'}`}>
                {settings.isOpen
                  ? `We're open! Estimated delivery: ${settings.estimatedDeliveryMins} mins`
                  : `We're currently closed.${settings.nextOpen ? ` Opens ${settings.nextOpen}` : ''}`}
              </div>
            </div>
          </div>
        </div>
      )}

      <h2 style={{ marginBottom: 16, fontFamily: 'var(--font-heading)' }}>Frequently Asked Questions</h2>
      {FAQS.map((faq, i) => (
        <div key={i} className="faq-item">
          <button className="faq-question" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
            {faq.q}
            {openFaq === i ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </button>
          {openFaq === i && <div className="faq-answer">{faq.a}</div>}
        </div>
      ))}
    </div>
  );
}
