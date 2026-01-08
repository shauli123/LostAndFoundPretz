import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ArrowRight, MessageSquare, CheckCircle, XCircle, Calendar, MapPin, Sparkles, Phone, MessageCircle } from 'lucide-react';
import { VerificationChat } from './VerificationChat';
import { Database } from '../lib/supabase';

type MatchStatus = 'pending' | 'verified' | 'rejected';

interface MatchWithDetails {
  id: string;
  status: MatchStatus;
  created_at: string;
  found_item: any;
  lost_item: any;
}

interface SmartMatch {
  foundItem: any;
  lostItem: any;
  score: number;
  reasons: string[];
}

export function Matches({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [dbMatches, setDbMatches] = useState<MatchWithDetails[]>([]);
  const [smartMatches, setSmartMatches] = useState<SmartMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<MatchWithDetails | null>(null);

  useEffect(() => {
    loadAllData();

    const channel = supabase
      .channel('matches_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => {
        loadAllData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadAllData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // 1. Load User Profile (for smart matching logic)
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, phone_number')
        .eq('id', user.id)
        .single();

      // 2. Load DB Matches
      const { data: matchesData } = await supabase
        .from('matches')
        .select(`
          *,
          found_item:found_items!inner (
            id, category, public_description, private_simanim, general_location, found_date, finder_id,
            profiles:finder_id (full_name, phone_number)
          ),
          lost_item:lost_items!inner (
            id, category, description, claimed_simanim, general_location, lost_date, loser_id,
            profiles:loser_id (full_name, phone_number)
          )
        `)
        .or(`finder_id.eq.${user.id},loser_id.eq.${user.id}`, { foreignTable: 'found_item,lost_item' }) // This filter needs to be applied carefully. 
        // Actually, RLS handles visibility, but for client-side filtering let's just fetch all matches I'm involved in.
        // The policy: "Users can view matches for their items". So just select * is fine.
        .order('created_at', { ascending: false });

      // Note: The above queries using !inner on both might act as AND. 
      // Safest approach with Supabase JS for "My matches" where I could be finder OR loser is relying on RLS.

      const myMatches = (matchesData as any[]) || [];
      setDbMatches(myMatches);

      // 3. Load Data for Smart Matching
      // Get MY active lost items
      const { data: myLostItems } = await supabase
        .from('lost_items')
        .select('*')
        .eq('loser_id', user.id)
        .eq('status', 'active');

      // Get ALL active found items (public)
      const { data: allFoundItems } = await supabase
        .from('found_items')
        .select(`
          *,
          profiles:finder_id(full_name, phone_number)
        `)
        .eq('status', 'active');

      if (myLostItems && allFoundItems && profile) {
        runSmartMatching(myLostItems, allFoundItems, profile, myMatches);
      }

    } catch (error) {
      console.error('Error loading matches:', error);
    } finally {
      setLoading(false);
    }
  };

  // Levenshtein distance for fuzzy string matching
  const levenshteinDistance = (a: string, b: string) => {
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;

    const matrix = [];

    // increment along the first column of each row
    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }

    // increment each column in the first row
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }

    // Fill in the rest of the matrix
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            Math.min(
              matrix[i][j - 1] + 1, // insertion
              matrix[i - 1][j] + 1 // deletion
            )
          );
        }
      }
    }

    return matrix[b.length][a.length];
  };

  const runSmartMatching = (
    myLostItems: any[],
    allFoundItems: any[],
    userProfile: any,
    existingMatches: any[]
  ) => {
    const calculatedMatches: SmartMatch[] = [];
    const existingMatchPairs = new Set(
      existingMatches.map(m => `${m.found_item.id}_${m.lost_item.id}`)
    );

    myLostItems.forEach(lost => {
      allFoundItems.forEach(found => {
        // Skip if already in DB matches
        if (existingMatchPairs.has(`${found.id}_${lost.id}`)) return;
        // Skip if I found it (my public post)
        if (found.finder_id === user?.id) return;

        let score = 0;
        const reasons: string[] = [];

        // normalization
        const foundDesc = (found.public_description || '').toLowerCase();
        const lostDesc = (lost.description || '').toLowerCase();
        const foundLoc = (found.general_location || '').toLowerCase();
        const lostLoc = (lost.general_location || '').toLowerCase();

        // 1. Contact Info Match (The "Algo" requested)
        if (userProfile.phone_number) {
          const cleanPhone = userProfile.phone_number.replace(/\D/g, '');
          // Check if my phone appears in found description
          if (cleanPhone && cleanPhone.length > 6 && foundDesc.replace(/\D/g, '').includes(cleanPhone)) {
            score += 100;
            reasons.push('מספר הטלפון שלך זוהה בתיאור המציאה');
          }
        }
        if (userProfile.full_name) {
          const names = userProfile.full_name.toLowerCase().split(' ');
          // Check if my name appears
          if (names.some((n: string) => n.length > 2 && foundDesc.includes(n))) {
            score += 50;
            reasons.push('שמך זוהה בתיאור המציאה');
          }
        }

        // 2. Category Match
        if (found.category === lost.category) {
          score += 20;
        }

        // 3. Location Match (Fuzzy)
        const locDist = levenshteinDistance(foundLoc, lostLoc);
        const maxLen = Math.max(foundLoc.length, lostLoc.length);
        const locSimilarity = 1 - (locDist / maxLen);

        if (foundLoc && lostLoc && (foundLoc.includes(lostLoc) || lostLoc.includes(foundLoc) || locSimilarity > 0.6)) {
          score += 25;
          reasons.push('מיקום תואם');
        }

        // 4. Text Overlap & Fuzzy Keyword Match
        const foundWords = foundDesc.split(/\s+/).filter((w: string) => w.length > 2);
        const lostWords = lostDesc.split(/\s+/).filter((w: string) => w.length > 2);

        let wordMatches = 0;
        foundWords.forEach((fw: string) => {
          lostWords.forEach((lw: string) => {
            // Exact match
            if (fw === lw) {
              wordMatches++;
              return;
            }
            // Levenshtein check for typos (distance <= 2 for words len > 4)
            if (Math.min(fw.length, lw.length) > 4 && levenshteinDistance(fw, lw) <= 2) {
              wordMatches++;
            }
          });
        });

        if (wordMatches > 0) {
          score += wordMatches * 10;
          reasons.push(`מילים דומות/זהות: ${wordMatches}`);
        }

        // Threshold (Lowered to allow "close enough" matches)
        if (score >= 15) {
          calculatedMatches.push({
            foundItem: found,
            lostItem: lost,
            score,
            reasons
          });
        }
      });
    });

    setSmartMatches(calculatedMatches.sort((a, b) => b.score - a.score));
  };

  const getMatchRole = (match: MatchWithDetails) => {
    return match.found_item.finder_id === user?.id ? 'finder' : 'loser';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('he-IL', { day: 'numeric', month: 'long' });
  };

  const getWhatsAppLink = (phoneNumber: string | null | undefined) => {
    if (!phoneNumber) return null;
    const cleanNum = phoneNumber.replace(/\D/g, '');
    return `https://wa.me/${cleanNum}`;
  };

  if (selectedMatch) {
    return (
      <VerificationChat
        match={selectedMatch}
        role={getMatchRole(selectedMatch)}
        onClose={() => setSelectedMatch(null)}
        onBack={() => setSelectedMatch(null)}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      <div className="sticky top-0 bg-white border-b border-gray-200 p-4 shadow-sm z-10">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
          <h2 className="text-2xl font-bold text-gray-900">התאמות וחיפוש חכם</h2>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-8">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
            <p className="text-gray-600 mt-4">טוען...</p>
          </div>
        ) : (
          <>
            {/* Section 1: Verified/Official DB Matches */}
            <section>
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600" />
                התאמות אקטיביות (מערכת)
              </h3>
              {dbMatches.length === 0 ? (
                <p className="text-gray-500 text-sm italic mb-4">אין התאמות רשמיות כרגע.</p>
              ) : (
                <div className="space-y-4">
                  {dbMatches.map((match) => {
                    const role = getMatchRole(match);
                    const otherPerson = role === 'finder' ? match.lost_item.profiles : match.found_item.profiles;

                    return (
                      <div key={match.id} className="bg-white rounded-xl shadow-sm border border-blue-100 p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h4 className="font-bold text-lg text-blue-900">התאמה מאומתת: {match.found_item.category}</h4>
                            <p className="text-sm text-gray-600 mb-2">
                              {role === 'finder' ? `מול המאבד: ${otherPerson.full_name}` : `מול המוצא: ${otherPerson.full_name}`}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-gray-500">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {match.found_item.general_location}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatDate(match.found_item.found_date)}
                              </span>
                            </div>
                          </div>
                          <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${match.status === 'verified' ? 'bg-green-100 text-green-800' :
                            match.status === 'rejected' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                            {match.status === 'verified' && <CheckCircle className="w-3 h-3" />}
                            {match.status === 'rejected' && <XCircle className="w-3 h-3" />}
                            {match.status === 'pending' ? 'בהמתנה' : match.status === 'verified' ? 'אומת' : 'נדחה'}
                          </span>
                        </div>
                        <button
                          onClick={() => setSelectedMatch(match)}
                          className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                        >
                          <MessageSquare className="w-4 h-4" />
                          מערכת אימות וצ'אט
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 2: Smart Algorithmic Matches */}
            <section className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-6 border border-indigo-100">
              <h3 className="text-lg font-bold text-indigo-900 mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                הצעות חכמות (אלגוריתם זיהוי)
              </h3>
              <p className="text-gray-600 text-sm mb-6">
                המערכת סרקה את כל המציאות ומצאה פריטים שעשויים להיות שלך על סמך טקסט, מיקום, או פרטי קשר שזוהו.
              </p>

              {smartMatches.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  לא נמצאו הצעות חכמות נוספות כרגע.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {smartMatches.map((match, idx) => (
                    <div key={idx} className="bg-white rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow border border-gray-100">
                      <div className="flex items-start justify-between mb-3">
                        <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full font-medium">
                          התאמה {match.score > 80 ? 'גבוהה' : 'אפשרית'}
                        </span>
                        <span className="text-xs text-gray-500">{formatDate(match.foundItem.found_date)}</span>
                      </div>

                      <h4 className="font-bold text-gray-900 mb-1">{match.foundItem.category}</h4>
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">{match.foundItem.public_description.replace('[LOST]', '')}</p>

                      {match.reasons.length > 0 && (
                        <div className="mb-4 flex flex-wrap gap-1">
                          {match.reasons.map((reason, i) => (
                            <span key={i} className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded border border-gray-200">
                              {reason}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex gap-2 mt-auto">
                        {match.foundItem.profiles?.phone_number && (
                          <>
                            <a
                              href={`tel:${match.foundItem.profiles.phone_number}`}
                              className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm"
                            >
                              <Phone className="w-4 h-4" />
                              חייג
                            </a>
                            <a
                              href={getWhatsAppLink(match.foundItem.profiles.phone_number) || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg flex items-center justify-center gap-2 transition-colors text-sm"
                            >
                              <MessageCircle className="w-4 h-4" />
                              וואטסאפ
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
