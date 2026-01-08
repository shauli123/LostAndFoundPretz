import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ArrowRight, ArrowLeft, Check, AlertCircle, Lock } from 'lucide-react';

const CATEGORIES = [
  'מכשירים אלקטרוניים',
  'ביגוד והנעלה',
  'כסף ומסמכים',
  'תכשיטים',
  'מפתחות',
  'תיקים וארנקים',
  'משקפיים',
  'אחר',
];

export function ReportFoundItem({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    category: '',
    generalLocation: '',
    foundDate: new Date().toISOString().split('T')[0],
    publicDescription: '',
    privateSimanim: '',
  });

  const handleSubmit = async () => {
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const { error: insertError } = await supabase.from('found_items').insert({
        finder_id: user.id,
        category: formData.category,
        public_description: formData.publicDescription,
        private_simanim: formData.privateSimanim,
        general_location: formData.generalLocation,
        found_date: formData.foundDate,
        status: 'active',
      });

      if (insertError) throw insertError;

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'אירעה שגיאה');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.category !== '';
      case 2:
        return formData.generalLocation && formData.foundDate;
      case 3:
        return formData.privateSimanim.length > 0;
      case 4:
        return formData.publicDescription.length > 0;
      default:
        return false;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">דיווח על אבידה שנמצאה</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
            >
              ×
            </button>
          </div>

          <div className="flex items-center gap-2">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`flex-1 h-2 rounded-full transition-colors ${
                  s <= step ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <div className="p-6">
          {step === 1 && (
            <div>
              <h3 className="text-xl font-semibold mb-4">בחר קטגוריה</h3>
              <div className="grid grid-cols-2 gap-3">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFormData({ ...formData, category: cat })}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      formData.category === cat
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  איפה מצאת את החפץ? (אזור כללי בלבד)
                </label>
                <input
                  type="text"
                  value={formData.generalLocation}
                  onChange={(e) => setFormData({ ...formData, generalLocation: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="לדוגמה: ירושלים - רחוב בן יהודה"
                />
                <p className="mt-2 text-sm text-gray-500">
                  אל תציין מיקום מדויק - רק שכונה או רחוב כללי
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  מתי מצאת את החפץ?
                </label>
                <input
                  type="date"
                  value={formData.foundDate}
                  onChange={(e) => setFormData({ ...formData, foundDate: e.target.value })}
                  max={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 flex gap-3">
                <Lock className="w-6 h-6 text-amber-600 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-amber-900 mb-1">סימנים מובהקים - רק לעיניך!</h4>
                  <p className="text-sm text-amber-800">
                    התיאור הזה לא יהיה גלוי לאף אחד. הוא ישמש אותך לאימות זהות המאבד.
                    תוכל להשוות את הסימנים שהמאבד יספק מול התיאור הזה.
                  </p>
                </div>
              </div>

              <h3 className="text-xl font-semibold mb-4">סימנים מזהים פרטיים</h3>
              <textarea
                value={formData.privateSimanim}
                onChange={(e) => setFormData({ ...formData, privateSimanim: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[150px]"
                placeholder="דוגמאות לסימנים:&#10;- משקל מדויק&#10;- שריטה ספציפית במקום מסוים&#10;- מספר פריטים במדויק&#10;- כיתוב או תוכן ספציפי&#10;- מספר סידורי או קוד&#10;&#10;שים לב: ככל שהסימנים יהיו מדויקים יותר, כך תוכל לאמת בצורה טובה יותר את המאבד האמיתי."
              />
            </div>
          )}

          {step === 4 && (
            <div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h4 className="font-semibold text-blue-900 mb-1">תיאור כללי - גלוי לציבור</h4>
                <p className="text-sm text-blue-800">
                  תיאור זה יהיה גלוי לכל המשתמשים. אל תכלול סימנים מזהים!
                </p>
              </div>

              <h3 className="text-xl font-semibold mb-4">תיאור כללי לציבור</h3>
              <textarea
                value={formData.publicDescription}
                onChange={(e) => setFormData({ ...formData, publicDescription: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[120px]"
                placeholder="דוגמה: נמצא ארנק כחול באזור המרכז. למי שאיבד - נא לתאר את התכולה והסימנים המזהים."
              />

              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-3">סיכום הדיווח:</h4>
                <dl className="space-y-2 text-sm">
                  <div className="flex">
                    <dt className="font-medium text-gray-700 ml-2">קטגוריה:</dt>
                    <dd className="text-gray-900">{formData.category}</dd>
                  </div>
                  <div className="flex">
                    <dt className="font-medium text-gray-700 ml-2">מיקום:</dt>
                    <dd className="text-gray-900">{formData.generalLocation}</dd>
                  </div>
                  <div className="flex">
                    <dt className="font-medium text-gray-700 ml-2">תאריך:</dt>
                    <dd className="text-gray-900">
                      {new Date(formData.foundDate).toLocaleDateString('he-IL')}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6 flex items-center justify-between">
          <button
            onClick={() => setStep(Math.max(1, step - 1))}
            disabled={step === 1}
            className="flex items-center gap-2 px-6 py-3 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ArrowRight className="w-5 h-5" />
            חזור
          </button>

          {step < 4 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={!canProceed()}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              המשך
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading || !canProceed()}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'שולח...' : (
                <>
                  <Check className="w-5 h-5" />
                  פרסם דיווח
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
