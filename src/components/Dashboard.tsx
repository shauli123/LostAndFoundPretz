import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Search, PackagePlus, LogOut, Book, Calendar, MapPin, Phone, MessageCircle } from 'lucide-react';
import { Database } from '../lib/supabase';

type FoundItem = Database['public']['Tables']['found_items']['Row'];

interface FoundItemWithProfile extends FoundItem {
  profiles?: {
    full_name: string;
    phone_number: string | null;
  };
}

export function Dashboard({
  onReportFound,
  onReportLost,
  onShowGuide,
  onShowMatches,
}: {
  onReportFound: () => void;
  onReportLost: () => void;
  onShowGuide: () => void;
  onShowMatches: () => void;
}) {
  const { signOut, user } = useAuth();
  const [items, setItems] = useState<FoundItemWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'found' | 'lost_public'>('found');

  useEffect(() => {
    loadItems();

    const channel = supabase
      .channel('found_items_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'found_items' }, () => {
        loadItems();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadItems = async () => {
    try {
      const { data, error } = await supabase
        .from('found_items')
        .select(`
          *,
          profiles:finder_id (
            full_name,
            phone_number
          )
        `)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const filteredItems = items.filter((item) => {
    const isLostPost = item.public_description.startsWith('[LOST]');
    const matchesTab = activeTab === 'found' ? !isLostPost : isLostPost;

    if (!matchesTab) return false;

    if (!searchTerm) return true;

    const term = searchTerm.toLowerCase();
    return (
      item.public_description.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term) ||
      item.general_location.toLowerCase().includes(term)
    );
  });

  const getWhatsAppLink = (phoneNumber: string | null | undefined) => {
    if (!phoneNumber) return null;
    const cleanNum = phoneNumber.replace(/\D/g, '');
    return `https://wa.me/${cleanNum}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex-1 max-w-md relative">
            <Search className="absolute right-3 top-2.5 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="חיפוש אבידות ומציאות..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 text-right"
              dir="rtl"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onShowMatches}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-blue-600 font-medium text-sm flex items-center gap-1"
            >
              <PackagePlus className="w-4 h-4" />
              התאמות
            </button>
            <button
              onClick={onShowGuide}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="מדריך הלכתי"
            >
              <Book className="w-6 h-6 text-blue-600" />
            </button>
            <button
              onClick={signOut}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="התנתקות"
            >
              <LogOut className="w-6 h-6 text-gray-600" />
            </button>
          </div>

          <h1 className="text-xl md:text-2xl font-bold text-blue-900 hidden md:block">השבת אבידה</h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <button
            onClick={onReportFound}
            className="bg-gradient-to-br from-blue-600 to-blue-700 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-100 flex items-center justify-center gap-4"
          >
            <PackagePlus className="w-10 h-10" />
            <div className="text-right">
              <h2 className="text-xl font-bold">מצאתי משהו</h2>
              <p className="text-blue-100 text-sm">דווח על אבידה שמצאת</p>
            </div>
          </button>

          <button
            onClick={onReportLost}
            className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-100 flex items-center justify-center gap-4"
          >
            <Search className="w-10 h-10" />
            <div className="text-right">
              <h2 className="text-xl font-bold">איבדתי משהו</h2>
              <p className="text-blue-100 text-sm">דווח ופרסם לכולם</p>
            </div>
          </button>
        </div>

        <section>
          <div className="flex items-center gap-4 mb-6 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('found')}
              className={`pb-3 px-4 text-lg font-bold transition-colors border-b-2 ${activeTab === 'found'
                  ? 'text-blue-600 border-blue-600'
                  : 'text-gray-500 border-transparent hover:text-gray-700'
                }`}
            >
              לוח מציאות
            </button>
            <button
              onClick={() => setActiveTab('lost_public')}
              className={`pb-3 px-4 text-lg font-bold transition-colors border-b-2 ${activeTab === 'lost_public'
                  ? 'text-blue-600 border-blue-600'
                  : 'text-gray-500 border-transparent hover:text-gray-700'
                }`}
            >
              לוח אבידות (ציבורי)
            </button>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
              <p className="text-gray-600 mt-4">טוען...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl shadow-sm">
              <PackagePlus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">
                {activeTab === 'found' ? 'אין מציאות התואמות את החיפוש' : 'אין אבידות שפורסמו לאחרונה'}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow p-6 border border-gray-100 flex flex-col"
                >
                  <div className="flex items-start justify-between mb-3">
                    <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 text-sm font-medium rounded-full">
                      {item.category}
                    </span>
                  </div>

                  <p className="text-gray-700 mb-4 flex-grow">
                    {item.public_description.replace('[LOST]', '').trim()}
                  </p>

                  <div className="space-y-3 text-sm text-gray-600 mt-auto pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span>{item.general_location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>{activeTab === 'found' ? 'נמצא: ' : 'אבד: '}{formatDate(item.found_date)}</span>
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-2 flex flex-col gap-2">
                      {/* Contact Buttons (if phone exists) */}
                      {item.profiles?.phone_number && (
                        <div className="flex gap-2">
                          <a
                            href={`tel:${item.profiles.phone_number}`}
                            className="flex-1 flex items-center justify-center gap-2 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg transition-colors"
                          >
                            <Phone className="w-4 h-4" />
                            התקשר
                          </a>
                          <a
                            href={getWhatsAppLink(item.profiles.phone_number) || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 flex items-center justify-center gap-2 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" />
                            וואטסאפ
                          </a>
                        </div>
                      )}

                      {/* Owner Actions (Delete/Return) */}
                      {user && item.finder_id === user.id && (
                        <button
                          onClick={async () => {
                            if (!window.confirm('האם אתה בטוח שברצונך להסיר את הפוסט? פעולה זו תסמן את הפריט כ"הוחזר/נמצא" ותסיר אותו מהלוח.')) return;

                            try {
                              const { error } = await supabase
                                .from('found_items')
                                .update({ status: 'returned' })
                                .eq('id', item.id);

                              if (error) throw error;
                              loadItems(); // Refresh list
                            } catch (err) {
                              console.error('Error removing item:', err);
                              alert('אירעה שגיאה בהסרת הפריט');
                            }
                          }}
                          className="w-full flex items-center justify-center gap-2 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors border border-red-200 mt-1"
                        >
                          <LogOut className="w-4 h-4 rotate-180" />
                          סמן כהוחזר / הסר מהלוח
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
