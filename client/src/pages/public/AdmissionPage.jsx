import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, Phone } from "lucide-react";
import Bi from "../../components/Bi";
import SEO from "../../components/SEO";
import { Spinner, fileUrl, scheduleText, useFetch } from "../../components/ui";
import { LEVELS } from "../../lib/enrollQuestions";
import { formatFee, priceSuffix } from "../../lib/courseOptions";
import useApplyForm from "../../lib/useApplyForm";
import { SITE_URL } from "../../seo/config";

const GENDERS = [{ value: "Male", bn: "পুরুষ" }, { value: "Female", bn: "মহিলা" }];
const fmtStart = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
const card = "bg-white rounded-xl border border-gray-200 shadow-sm";
const line = "w-full bg-transparent border-0 border-b border-gray-300 py-2 text-base text-gray-900 placeholder:text-gray-400 outline-none focus:border-indigo-600 focus:shadow-[0_1px_0_0_var(--color-indigo-600)] transition";

// A course's own admission form, one question per card like a Google Form: /admission/<course id>.
// The office shares the link on Facebook; api/admission.js gives Facebook the course's name and picture.
export default function AdmissionPage() {
  const { courseId } = useParams();
  const { data, loading, error, reload } = useFetch("/courses?withBatches=1", { initial: [] });
  const course = (data || []).find((c) => c._id === courseId);

  return (
    <div className="min-h-screen bg-indigo-50 px-3 sm:px-4 pt-3 sm:pt-6 pb-12">
      <div className="max-w-2xl mx-auto space-y-3">
        {course ? (
          <CourseForm key={course._id} course={course} />
        ) : loading ? (
          <Spinner />
        ) : (
          <div className={`${card} border-t-[10px] border-t-indigo-600 p-6`}>
            <h1 className="text-2xl font-bold text-gray-900">{error ? "Could not open the form" : "This form is not open now"}</h1>
            <p className="text-gray-600 mt-2">{error ? "Please check your internet and try again. / ইন্টারনেট দেখে আবার চেষ্টা করুন।" : "Please see our other courses or call us. / আমাদের অন্য কোর্স দেখুন অথবা কল করুন।"}</p>
            {error ? (
              <button onClick={reload} className="mt-5 px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-bold"><Bi en="Try again" bn="আবার চেষ্টা করুন" /></button>
            ) : (
              <Link to="/courses" className="inline-block mt-5 px-6 py-2.5 rounded-lg bg-indigo-600 text-white font-bold"><Bi en="See courses" bn="কোর্স দেখুন" /></Link>
            )}
          </div>
        )}
        <footer className="pt-4 text-center text-sm text-gray-600">
          <a href="tel:+8801733235384" className="inline-flex items-center gap-2 font-semibold text-indigo-700"><Phone className="w-4 h-4" /> 01733-235384</a>
          <p className="mt-2"><Link to="/" className="inline-flex items-center gap-2 font-semibold text-gray-700"><img src="/AlBayanLogo.png" alt="" className="w-6 h-6 object-contain" /> Al Bayan Institute</Link></p>
        </footer>
      </div>
    </div>
  );
}

function CourseForm({ course }) {
  const { me, f, set, batches, ask, sending, error, errorField, done, already, submit } = useApplyForm(course);
  const pick = (k) => (value) => set(k)({ target: { value } });
  const wrong = (k) => (errorField === k ? error : "");

  // After a press of Submit, take the person to the question that needs an answer.
  const onSubmit = (e) => {
    submit(e);
    requestAnimationFrame(() => document.querySelector("form [role=alert]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  // Phones set to Bangla can type ০১৭...; the office needs ordinary digits.
  const setMobile = (e) => pick("mobile")(e.target.value.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d)));
  useEffect(() => { if (done) window.scrollTo(0, 0); }, [done]);

  const only = batches.length === 1 ? batches[0] : null;
  const details = [
    ["Teacher", "শিক্ষক", course.instructor],
    ["Duration", "মেয়াদ", course.duration],
    ["Starts", "শুরু", only?.startDate && fmtStart(only.startDate)],
    ["Class time", "ক্লাসের সময়", only && scheduleText(only)],
    ["Fee", "ফি", course.feeAmount > 0 && `${formatFee(course.feeAmount)} ${priceSuffix(course.courseType)}`],
  ].filter(([, , value]) => value);

  return (
    <>
      <SEO
        title={`${course.name} admission form`}
        description={`Apply online for ${course.name} at Al Bayan Institute, Subidbazar, Sylhet.`}
        url={`${SITE_URL}/admission/${course._id}`}
        image={fileUrl(course.thumbnail)}
        imageAlt={course.name}
      />
      {course.thumbnail && <img src={fileUrl(course.thumbnail)} alt={course.name} className={`${card} block w-full h-auto`} />}

      <header className={`${card} border-t-[10px] border-t-indigo-600 p-5 sm:p-6`}>
        <p className="text-sm font-semibold text-indigo-700"><Bi en="Admission form" bn="ভর্তি ফরম" /></p>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{course.name}</h1>
        {course.nameBn && <p className="text-lg text-gray-600">{course.nameBn}</p>}
        {!done && <>
          {course.description && <p className="text-gray-700 mt-3 whitespace-pre-line">{course.description}</p>}
          {details.length > 0 && (
            <dl className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {details.map(([en, bn, value]) => (
                <div key={en}><dt className="text-gray-500"><Bi en={en} bn={bn} /></dt><dd className="font-semibold text-gray-900">{value}</dd></div>
              ))}
            </dl>
          )}
          {/* A signed-in student's request is linked to their own ID, so the note is only for others. */}
          {!me && (
            <p className="mt-4 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-gray-800">
              <b>Already our student?</b> You don't need to fill this in.<br />
              <b>আপনি কি আমাদের শিক্ষার্থী?</b> তাহলে এই ফরম পূরণ করার দরকার নেই।
            </p>
          )}
          {me && <p className="mt-4 text-sm text-emerald-800">Signed in as <b>{me.name}</b>{me.studentId ? ` (${me.studentId})` : ""}. / আপনি লগইন করা আছেন।</p>}
          <p className="mt-4 pt-3 border-t border-gray-200 text-sm text-red-600">* <Bi en="Required" bn="অবশ্যই পূরণ করুন" /></p>
        </>}
        {done && (
          <div className="mt-4 pt-4 border-t border-gray-200" role="status">
            <p className="flex items-center gap-2 text-lg font-bold text-gray-900"><CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />{already ? "We already have your form" : "Your form has been sent"}</p>
            {already ? <>
              <p className="text-gray-700 mt-2">This number ({f.mobile}) has already applied for this course. We will call you, in sha Allah. To apply for another person with the same number, please call us.</p>
              <p className="text-gray-700 mt-1">এই নম্বর ({f.mobile}) থেকে এই কোর্সে আগেই আবেদন করা হয়েছে। আমরা আপনাকে কল করব, ইন শা আল্লাহ। একই নম্বরে আরেকজনের আবেদন করতে আমাদের কল করুন।</p>
            </> : <>
              <p className="text-gray-700 mt-2">JazakAllahu khairan. We will call you on {f.mobile}, in sha Allah.</p>
              <p className="text-gray-700 mt-1">জাযাকাল্লাহু খাইরান। আপনার আবেদন পাওয়া গেছে। আমরা {f.mobile} নম্বরে আপনাকে কল করব, ইন শা আল্লাহ।</p>
            </>}
          </div>
        )}
      </header>

      {!done && (
        <form onSubmit={onSubmit} noValidate className="space-y-3">
          <TextQuestion id="name" en="Full name" bn="পূর্ণ নাম" required error={wrong("name")} value={f.name} onChange={set("name")} autoComplete="name" />
          <TextQuestion id="mobile" en="Mobile number" bn="মোবাইল নম্বর" required error={wrong("mobile")} value={f.mobile} onChange={setMobile} type="tel" placeholder="01XXXXXXXXX" autoComplete="tel" />
          <TextQuestion id="age" en="Age" bn="বয়স" value={f.age} onChange={set("age")} inputMode="numeric" />
          <ChoiceQuestion id="gender" en="Gender" bn="লিঙ্গ" value={f.gender} onPick={pick("gender")} options={GENDERS} />
          <TextQuestion id="address" en="Address" bn="ঠিকানা" value={f.address} onChange={set("address")} autoComplete="street-address" />
          <TextQuestion id="email" en="Email" bn="ইমেইল" value={f.email} onChange={set("email")} type="email" autoComplete="email" />
          {batches.length > 1 && (
            <ChoiceQuestion id="batch" en="Which batch?" bn="কোন ব্যাচ?" value={f.batch} onPick={pick("batch")}
              options={[...batches.map((b) => ({ value: b._id, label: b.name, note: [b.startDate && `Starts ${fmtStart(b.startDate)}`, scheduleText(b)].filter(Boolean).join(" · ") })), { value: "", label: "Any batch", bn: "যেকোনো ব্যাচ" }]} />
          )}
          {ask.quran && <ChoiceQuestion id="quranTilawat" en="How is your Quran tilawat?" bn="আপনার কুরআন তিলাওয়াত কেমন?" required error={wrong("quranTilawat")} value={f.quranTilawat} onPick={pick("quranTilawat")} options={LEVELS} />}
          {ask.arabic && <ChoiceQuestion id="arabicLevel" en="How is your Arabic?" bn="আপনার আরবি কেমন?" required error={wrong("arabicLevel")} value={f.arabicLevel} onPick={pick("arabicLevel")} options={LEVELS} />}
          {error && !errorField && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">{error}</p>}
          <button disabled={sending} className="w-full sm:w-auto px-8 py-3 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700 disabled:opacity-60 transition">{sending ? "Sending... / পাঠানো হচ্ছে..." : <Bi en="Submit" bn="জমা দিন" />}</button>
        </form>
      )}
    </>
  );
}

function Title({ en, bn, required }) {
  return <><Bi en={en} bn={bn} className="text-base font-semibold text-gray-900" />{required && <span className="text-red-600"> *</span>}</>;
}

function Problem({ id, text }) {
  if (!text) return null;
  return <p id={`${id}-error`} role="alert" className="mt-3 flex items-start gap-2 text-sm text-red-700"><CircleAlert className="w-5 h-5 shrink-0" />{text}</p>;
}

function TextQuestion({ id, en, bn, required, error, ...rest }) {
  return (
    <div id={`q-${id}`} className={`${card} ${error ? "border-red-500" : ""} p-5 sm:p-6`}>
      <label htmlFor={id}><Title en={en} bn={bn} required={required} /></label>
      <input id={id} name={id} type="text" placeholder="Your answer / আপনার উত্তর" aria-required={required} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} className={`${line} mt-3`} {...rest} />
      <Problem id={id} text={error} />
    </div>
  );
}

function ChoiceQuestion({ id, en, bn, required, error, value, onPick, options }) {
  return (
    <fieldset id={`q-${id}`} className={`${card} ${error ? "border-red-500" : ""} p-5 sm:p-6`} aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="float-left w-full mb-2"><Title en={en} bn={bn} required={required} /></legend>
      <div className="clear-both">
        {options.map((o) => (
          <label key={o.value} className="flex items-start gap-3 py-2 cursor-pointer">
            <input type="radio" name={id} value={o.value} checked={value === o.value} onChange={() => onPick(o.value)} className="w-5 h-5 mt-0.5 shrink-0 accent-indigo-600" />
            <span className="text-gray-800">{o.bn ? <Bi en={o.label || o.value} bn={o.bn} /> : o.label}{o.note && <span className="block text-sm text-gray-500">{o.note}</span>}</span>
          </label>
        ))}
      </div>
      <Problem id={id} text={error} />
    </fieldset>
  );
}
