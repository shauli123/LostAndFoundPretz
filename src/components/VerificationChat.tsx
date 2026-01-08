import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ArrowRight, Send, CheckCircle, XCircle, Lock, Eye } from 'lucide-react';

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_simanim_submission: boolean;
  created_at: string;
}

interface MatchDetails {
  id: string;
  status: 'pending' | 'verified' | 'rejected';
  found_item: {
    id: string;
    category: string;
    public_description: string;
    private_simanim: string;
    finder_id: string;
    profiles: {
      full_name: string;
    };
  };
  lost_item: {
    id: string;
    description: string;
    claimed_simanim: string;
    loser_id: string;
    profiles: {
      full_name: string;
    };
  };
}

export function VerificationChat({
  match,
  role,
  onClose,
  onBack,
}: {
  match: MatchDetails;
  role: 'finder' | 'loser';
  onClose: () => void;
  onBack: () => void;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPrivateSimanim, setShowPrivateSimanim] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const otherUserId = role === 'finder' ? match.lost_item.loser_id : match.found_item.finder_id;
  const otherUserName =
    role === 'finder'
      ? match.lost_item.profiles.full_name
      : match.found_item.profiles.full_name;

  useEffect(() => {
    loadMessages();

    const channel = supabase
      .channel(`messages_${match.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `match_id=eq.${match.id}`,
        },
        () => {
          loadMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [match.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('match_id', match.id)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const sendMessage = async (isSimanim = false) => {
    if (!user || !newMessage.trim()) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('messages').insert({
        match_id: match.id,
        sender_id: user.id,
        receiver_id: otherUserId,
        content: newMessage,
        is_simanim_submission: isSimanim,
      });

      if (error) throw error;
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateMatchStatus = async (status: 'verified' | 'rejected') => {
    try {
      const { error: matchError } = await supabase
        .from('matches')
        .update({ status })
        .eq('id', match.id);

      if (matchError) throw matchError;

      if (status === 'verified') {
        await supabase
          .from('found_items')
          .update({ status: 'returned' })
          .eq('id', match.found_item.id);

        await supabase
          .from('lost_items')
          .update({ status: 'found' })
          .eq('id', match.lost_item.id);
      }

      onBack();
    } catch (error) {
      console.error('Error updating match status:', error);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col">
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{otherUserName}</h2>
              <p className="text-sm text-gray-600">{match.found_item.category}</p>
            </div>
          </div>

          {role === 'finder' && match.status === 'pending' && (
            <div className="flex gap-2">
              <button
                onClick={() => updateMatchStatus('verified')}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
              >
                <CheckCircle className="w-4 h-4" />
                אשר החזרה
              </button>
              <button
                onClick={() => updateMatchStatus('rejected')}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
              >
                <XCircle className="w-4 h-4" />
                דחה
              </button>
            </div>
          )}
        </div>
      </div>

      {role === 'finder' && (
        <div className="bg-amber-50 border-b border-amber-200 p-4">
          <div className="max-w-4xl mx-auto">
            <button
              onClick={() => setShowPrivateSimanim(!showPrivateSimanim)}
              className="flex items-center gap-2 text-amber-900 hover:text-amber-950 font-medium"
            >
              {showPrivateSimanim ? (
                <Eye className="w-5 h-5" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
              {showPrivateSimanim ? 'הסתר סימנים פרטיים' : 'הצג סימנים פרטיים'}
            </button>

            {showPrivateSimanim && (
              <div className="mt-3 p-3 bg-white rounded-lg border border-amber-300">
                <h4 className="font-semibold text-amber-900 mb-2">הסימנים שרשמת:</h4>
                <p className="text-gray-800 text-sm whitespace-pre-wrap">
                  {match.found_item.private_simanim}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto space-y-4">
          {role === 'loser' && match.status === 'pending' && messages.length === 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
              <p className="text-blue-900 font-medium mb-2">כעת עליך לספק סימנים מזהים</p>
              <p className="text-blue-800 text-sm">
                תאר את הסימנים המזהים של החפץ שלך בצורה מדויקת. המוצא ישווה את הסימנים
                לחפץ שנמצא.
              </p>
            </div>
          )}

          {messages.map((msg) => {
            const isMe = msg.sender_id === user?.id;
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[70%] rounded-2xl px-4 py-3 ${
                    isMe
                      ? 'bg-white border border-gray-200'
                      : 'bg-blue-600 text-white'
                  }`}
                >
                  {msg.is_simanim_submission && (
                    <div
                      className={`text-xs font-medium mb-1 flex items-center gap-1 ${
                        isMe ? 'text-amber-700' : 'text-blue-100'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      סימנים מזהים
                    </div>
                  )}
                  <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                  <p
                    className={`text-xs mt-1 ${
                      isMe ? 'text-gray-500' : 'text-blue-100'
                    }`}
                  >
                    {formatTime(msg.created_at)}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {match.status === 'verified' && (
        <div className="bg-green-50 border-t border-green-200 p-4">
          <div className="max-w-4xl mx-auto text-center">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-2" />
            <h3 className="text-green-900 font-bold text-lg">החזרה אושרה!</h3>
            <p className="text-green-800 text-sm">
              החפץ אומת והוחזר בהצלחה. מזל טוב!
            </p>
          </div>
        </div>
      )}

      {match.status === 'rejected' && (
        <div className="bg-red-50 border-t border-red-200 p-4">
          <div className="max-w-4xl mx-auto text-center">
            <XCircle className="w-12 h-12 text-red-600 mx-auto mb-2" />
            <h3 className="text-red-900 font-bold text-lg">ההתאמה נדחתה</h3>
            <p className="text-red-800 text-sm">
              הסימנים לא תאמו את החפץ שנמצא.
            </p>
          </div>
        </div>
      )}

      {match.status === 'pending' && (
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-2">
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={
                  role === 'loser'
                    ? 'תאר את הסימנים המזהים...'
                    : 'כתוב הודעה...'
                }
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={2}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(role === 'loser');
                  }
                }}
              />
              <button
                onClick={() => sendMessage(role === 'loser')}
                disabled={loading || !newMessage.trim()}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            {role === 'loser' && (
              <p className="text-xs text-gray-500 mt-2">
                ההודעה שלך תסומן כ"סימנים מזהים" ותשמש לאימות הבעלות
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
