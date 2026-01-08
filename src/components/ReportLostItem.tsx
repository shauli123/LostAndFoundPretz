import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { AlertCircle, Check, Search, Globe } from 'lucide-react';
import { Database } from '../lib/supabase';

type FoundItem = Database['public']['Tables']['found_items']['Row'];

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

export function ReportLostItem({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [matchingItems, setMatchingItems] = useState<FoundItem[]>([]);
  const [isPublic, setIsPublic] = useState(false);

  const [formData, setFormData] = useState({
    category: '',
    description: '',
    claimedSimanim: '',
    generalLocation: '',
    lostDate: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (formData.category && formData.generalLocation) {
      searchForMatches();
    }
  }, [formData.category, formData.generalLocation]);

  const searchForMatches = async () => {
    try {
      const { data, error } = await supabase
        .from('found_items')
        .select('*')
        .eq('category', formData.category)
        .eq('status', 'active')
        .ilike('general_location', `%${formData.generalLocation}%`)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      setMatchingItems(data || []);
    } catch (err) {
      console.error('Error searching for matches:', err);
    }
  };

  const handleSubmit = async () => {
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      // 1. Create the standard Lost Item (for system matching)
      const { data: lostItem, error: insertError } = await supabase
        .from('lost_items')
        .insert({
          loser_id: user.id,
          category: formData.category,
          description: formData.description,
          claimed_simanim: formData.claimedSimanim,
          general_location: formData.generalLocation,
          lost_date: formData.lostDate,
          status: 'active',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // 2. If Public Post requested, create a "Found Item" entry that acts as a Public Lost Post
      if (isPublic) {
        const { error: publicPostError } = await supabase
          .from('found_items')
          .insert({
            finder_id: user.id, // User is identifying as the "finder" (poster) of this public notice
            category: formData.category,
            public_description: `[LOST] ${formData.description}`, // Special prefix to identify lost posts in found feed
            private_simanim: formData.claimedSimanim || 'פורסם על ידי המאבד',
            general_location: formData.generalLocation,
            found_date: formData.lostDate,
            status: 'active'
          });

        if (publicPostError) throw publicPostError;
      }

      // 3. Create matches with existing found items
      if (matchingItems.length > 0 && lostItem) {
        for (const foundItem of matchingItems) {
          // Avoid matching with own public posts if any exist (though newly created one won't be in matchingItems yet)
          if (foundItem.finder_id !== user.id) {
            await supabase.from('matches').insert({
              found_item_id: foundItem.id,
              lost_item_id: lostItem.id,
              status: 'pending',
            });
          }
        }
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'אירעה שגיאה');
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = () => {
    return (
      formData.category &&
      formData.description &&
      formData.claimedSimanim &&
      formData.generalLocation &&
      formData.lostDate
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 z-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">דיווח על אובדן</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
            >
              ×
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              קטגוריה *
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">בחר קטגוריה</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              תיאור החפץ *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[100px]"
              placeholder="תאר את החפץ שאיבדת בצורה כללית"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              סימנים מזהים (סימנים מובהקים) *
            </label>
            <textarea
              value={formData.claimedSimanim}
              onChange={(e) => setFormData({ ...formData, claimedSimanim: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[120px]"
              placeholder="פרט את הסימנים המזהים של החפץ שלך:&#10;- משקל מדויק&#10;- שריטות או סימנים ספציפיים&#10;- מספר פריטים&#10;- תוכן מדויק&#10;- מספרים סידוריים"
            />
            <p className="mt-2 text-sm text-gray-500">
              סימנים אלו ישמשו לאימות הבעלות שלך מול המוצא
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              איפה איבדת? (אזור כללי) *
            </label>
            <input
              type="text"
              value={formData.generalLocation}
              onChange={(e) => setFormData({ ...formData, generalLocation: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="לדוגמה: ירושלים - רחוב בן יהודה"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              מתי איבדת? *
            </label>
            <input
              type="date"
              value={formData.lostDate}
              onChange={(e) => setFormData({ ...formData, lostDate: e.target.value })}
              max={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
            <div className="flex h-5 items-center">
              <input
                id="public_post"
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </div>
            <div className="ml-3 text-sm">
              <label htmlFor="public_post" className="font-medium text-gray-700 flex items-center gap-2">
                פרסם גם בלוח האבידות הציבורי
                <Globe className="w-4 h-4 text-blue-500" />
              </label>
              <p className="text-gray-500">
                סימון אפשרות זו יפרסם את האבידה בלוח הציבורי שחשוף לכולם, כדי שאנשים יוכלו ליצור איתך קשר אם מצאו משהו דומה.
              </p>
            </div>
          </div>

          {matchingItems.length > 0 && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-3">
                <Search className="w-5 h-5 text-green-600" />
                <h4 className="font-semibold text-green-900">
                  נמצאו {matchingItems.length} פריטים תואמים!
                </h4>
              </div>
              <p className="text-sm text-green-800">
                לאחר שליחת הדיווח, נצור עבורך התאמות אוטומטיות עם הפריטים שנמצאו.
                תוכל להתחיל בתהליך האימות עם המוצאים דרך מערכת ההודעות.
              </p>
            </div>
          )}
        </div>

        <div className="sticky bottom-0 bg-white border-t border-gray-200 p-6">
          <button
            onClick={handleSubmit}
            disabled={loading || !canSubmit()}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              'שולח...'
            ) : (
              <>
                <Check className="w-5 h-5" />
                שלח דיווח
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
