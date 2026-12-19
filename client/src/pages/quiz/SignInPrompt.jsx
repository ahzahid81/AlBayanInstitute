import { Link } from "react-router-dom";
import { Lock, LogIn, Clock } from "lucide-react";
import Bi from "../../components/Bi";

// Shown to visitors: the quiz needs a student account. No "create an account"
// link here: new students get the sign-up link from the office.
export default function SignInPrompt({ next = "/quiz" }) {
  return (
    <div className="max-w-lg mx-auto bg-white rounded-3xl border border-gray-200 shadow-sm p-8 text-center">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Lock className="w-7 h-7" /></div>
      <h2 className="mt-4 text-xl font-bold text-gray-900">Sign in to take the quiz</h2>
      <p className="text-gray-700 font-semibold">কুইজ দিতে লগইন করুন</p>
      <p className="mt-3 text-sm text-gray-600">Only students enrolled in the course by the office can take its quiz. Students who get the pass mark receive a certificate with their name.</p>
      <p className="mt-1 text-sm text-gray-500">শুধু অফিস থেকে কোর্সে ভর্তি করা শিক্ষার্থীরা সেই কোর্সের কুইজ দিতে পারবে। যারা পাস মার্ক পাবে, তারা নিজের নামে সনদপত্র পাবে।</p>
      <Link to={`/student-login?next=${encodeURIComponent(next)}`} className="mt-6 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700">
        <LogIn className="w-4 h-4" /><Bi en="Student Login" bn="স্টুডেন্ট লগইন" />
      </Link>
      <p className="mt-5 text-xs text-gray-400 flex items-start justify-center gap-1.5"><Clock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" /><span>No account yet? Ask the office for the sign-up link. / অ্যাকাউন্ট নেই? সাইন-আপ লিংকের জন্য অফিসে যোগাযোগ করুন।</span></p>
    </div>
  );
}
