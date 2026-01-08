import { ArrowRight, Book, Lock, Eye, MessageSquare, CheckCircle } from 'lucide-react';

export function HalakhaGuide({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
      <div className="sticky top-0 bg-white border-b border-gray-200 p-4">
        <div className="max-w-4xl mx-auto flex items-center gap-4">
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowRight className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-3">
            <Book className="w-8 h-8 text-blue-600" />
            <h2 className="text-2xl font-bold text-gray-900">מדריך הלכתי - השבת אבידה</h2>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-8">
        <section className="bg-blue-50 border border-blue-200 rounded-xl p-6">
          <h3 className="text-2xl font-bold text-blue-900 mb-4">מצוות השבת אבידה</h3>
          <p className="text-gray-800 leading-relaxed mb-4">
            מצוות השבת אבידה היא מצווה חשובה בתורה, כפי שנאמר: "לא תראה את שור אחיך או את
            שיהו נדחים והתעלמת מהם, השב תשיבם לאחיך" (דברים כב, א).
          </p>
          <p className="text-gray-800 leading-relaxed">
            המערכת שלנו מיועדת לעזור לך למלא מצווה זו בצורה הכי מדויקת, תוך שמירה על
            כללי ההלכה לזיהוי הבעלים האמיתי של האבידה.
          </p>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Lock className="w-6 h-6 text-amber-600" />
            <h3 className="text-xl font-bold text-gray-900">מהם "סימנים מובהקים"?</h3>
          </div>
          <p className="text-gray-800 leading-relaxed mb-4">
            סימן מובהק הוא סימן מזהה ברור וייחודי שמוכיח בוודאות שהאדם הוא הבעלים
            האמיתי של החפץ. זה עשוי לכלול:
          </p>
          <ul className="space-y-3 mr-6">
            <li className="flex gap-3">
              <span className="text-blue-600 font-bold">•</span>
              <div>
                <strong className="text-gray-900">מיקום מדויק של סימן:</strong>
                <span className="text-gray-700"> "יש שריטה בצד שמאל למטה, באורך 2 ס"מ"</span>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="text-blue-600 font-bold">•</span>
              <div>
                <strong className="text-gray-900">ספירה מדויקת:</strong>
                <span className="text-gray-700"> "יש בדיוק 347 ש"ח בארנק"</span>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="text-blue-600 font-bold">•</span>
              <div>
                <strong className="text-gray-900">משקל מדויק:</strong>
                <span className="text-gray-700"> "המחשב שוקל 1.4 ק"ג בדיוק"</span>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="text-blue-600 font-bold">•</span>
              <div>
                <strong className="text-gray-900">תוכן או כיתוב:</strong>
                <span className="text-gray-700"> "יש פתק עם המספר 052-1234567"</span>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="text-blue-600 font-bold">•</span>
              <div>
                <strong className="text-gray-900">מספר סידורי:</strong>
                <span className="text-gray-700"> "המספר הסידורי הוא ABC123456"</span>
              </div>
            </li>
          </ul>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Eye className="w-6 h-6 text-red-600" />
            <h3 className="text-xl font-bold text-gray-900">איסור גילוי הסימנים</h3>
          </div>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <p className="text-red-900 font-semibold mb-2">חשוב מאוד!</p>
            <p className="text-red-800">
              המוצא אסור לגלות את הסימנים המזהים באופן פומבי. אם יגלה את הסימנים, כל אחד
              יוכל לטעון שהחפץ שלו, גם אם הוא לא הבעלים האמיתי.
            </p>
          </div>
          <p className="text-gray-800 leading-relaxed">
            לכן, במערכת שלנו המוצא רושם את הסימנים באופן פרטי, והמאבד צריך לספק את
            הסימנים מעצמו כדי להוכיח שהוא הבעלים.
          </p>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <MessageSquare className="w-6 h-6 text-blue-600" />
            <h3 className="text-xl font-bold text-gray-900">תהליך האימות במערכת</h3>
          </div>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                1
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">המוצא מדווח על האבידה</h4>
                <p className="text-gray-700 text-sm">
                  המוצא מזין תיאור כללי (פומבי) וסימנים מזהים (פרטיים) שרק הוא רואה.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                2
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">המאבד מחפש את החפץ</h4>
                <p className="text-gray-700 text-sm">
                  המאבד רואה דיווחים כלליים על אבידות ומדווח על מה שהוא איבד, כולל הסימנים
                  המזהים שהוא זוכר.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                3
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">המערכת יוצרת התאמה</h4>
                <p className="text-gray-700 text-sm">
                  אם נמצא פריט תואם (קטגוריה, מיקום, תאריך), המערכת יוצרת התאמה ומאפשרת
                  צ'אט בין המוצא למאבד.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                4
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">אימות הסימנים</h4>
                <p className="text-gray-700 text-sm">
                  המאבד שולח את הסימנים המזהים בצ'אט. המוצא משווה אותם לסימנים הפרטיים שהוא
                  רשם ומחליט אם להחזיר את החפץ.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-green-600 text-white rounded-full flex items-center justify-center">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-1">החזרת האבידה</h4>
                <p className="text-gray-700 text-sm">
                  אם הסימנים תואמים, המוצא מאשר את ההחזרה ומתאם עם המאבד את מסירת החפץ.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white border border-gray-200 rounded-xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">מושגים נוספים</h3>

          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-blue-900 mb-2">יאוש (Yeush)</h4>
              <p className="text-gray-700 text-sm">
                יאוש הוא כאשר הבעלים התייאש מלמצוא את החפץ. אם היה יאוש לפני שנמצאה
                האבידה, יש להתייעץ עם רב מכיון שהדין משתנה במקרים מסוימים.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-blue-900 mb-2">הכרזה (Hachrazah)</h4>
              <p className="text-gray-700 text-sm">
                בזמן הבית המקדש היה צריך להכריז על אבידות במקומות מסוימים. כיום, חובת
                ההכרזה מתקיימת דרך פרסום באינטרנט ובמערכות כמו זו.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-blue-900 mb-2">סימן מובהק</h4>
              <p className="text-gray-700 text-sm">
                סימן מובהק הוא סימן מזהה ברור וייחודי שמאפשר זיהוי וודאי של הבעלים. רק
                סימנים מובהקים מספיקים להחזרת אבידה על פי ההלכה.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl p-6">
          <h3 className="text-xl font-bold mb-3">זכור - מצווה גדולה!</h3>
          <p className="leading-relaxed">
            השבת אבידה היא לא רק מצווה, אלא גם מעשה של חסד ורחמים. על ידי שימוש נכון
            במערכת זו ושמירה על כללי הסימנים, אתה מסייע למלא מצווה חשובה ומחזיר שמחה
            לאדם שאיבד את חפציו.
          </p>
        </section>

        <div className="text-center text-sm text-gray-500 pt-4 border-t border-gray-200">
          <p>
            המידע הזה הוא להנחיה כללית בלבד. במקרים מורכבים, יש להתייעץ עם רב מוסמך.
          </p>
        </div>
      </div>
    </div>
  );
}
