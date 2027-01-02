import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../services/api";
const logo = "/AlBayanLogo.png";
import { ArrowLeft, CalendarDays, Loader2 } from "lucide-react";
import { bdYear, bdDateLong } from "../../utils/bdTime";
import SEO from "../../components/SEO";
import { SITE_NAME, SITE_URL, absoluteUrl } from "../../seo/config";
import { fileUrl } from "../../components/ui";

export default function EventDetails() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch((err) => setError(err.response?.data?.message || "Event not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const jsonLd = event
    ? [
        {
          "@context": "https://schema.org",
          "@type": "Event",
          name: event.title,
          description:
            event.description ||
            `${event.title} — an event at Al Bayan Institute, Sylhet.`,
          url: `${SITE_URL}/events/${event._id}`,
          image: event.thumbnail ? [absoluteUrl(event.thumbnail)] : undefined,
          startDate: event.createdAt,
          organizer: {
            "@type": "Organization",
            name: SITE_NAME,
            url: SITE_URL,
          },
          eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
          location: {
            "@type": "Place",
            name: SITE_NAME,
            address: {
              "@type": "PostalAddress",
              streetAddress:
                "Subidbazar, Sylhet",
              addressLocality: "Sylhet",
              addressCountry: "BD",
            },
          },
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: SITE_URL,
            },
            {
              "@type": "ListItem",
              position: 2,
              name: "Events",
              item: `${SITE_URL}/events`,
            },
            {
              "@type": "ListItem",
              position: 3,
              name: event.title,
              item: `${SITE_URL}/events/${event._id}`,
            },
          ],
        },
      ]
    : undefined;

  return (
    <div className="min-h-screen bg-white">
      <SEO
        title={event ? event.title : "Event"}
        description={
          error
            ? "This event could not be found."
            : event?.description
              ? event.description.slice(0, 160)
              : event
                ? `${event.title} — an event at Al Bayan Institute, Sylhet.`
                : "Explore the latest events and activities at Al Bayan Institute, Sylhet."
        }
        keywords={event ? `${event.title}, Al Bayan Institute event` : undefined}
        type="article"
        url={`${SITE_URL}/events/${id}`}
        image={event?.thumbnail ? absoluteUrl(event.thumbnail) : undefined}
        imageAlt={event?.title}
        noindex={!!error}
        jsonLd={jsonLd}
      />

      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-gray-200/70 shadow-[0_6px_24px_-16px_rgb(28_26_24/0.2)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <img src={logo} alt="Al Bayan Institute" className="w-9 h-9 object-contain flex-shrink-0" />
            <span className="text-base sm:text-lg font-bold text-gray-900 leading-tight">Al Bayan Institute</span>
          </Link>
          <Link
            to="/student-login"
            className="px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50 rounded-xl transition whitespace-nowrap"
          >
            Student Login
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Link
          to="/"
          className="group inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" /> Back to Home
        </Link>

        {loading ? (
          <div className="mt-12 text-center">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-sm text-gray-400 mt-4">Loading event...</p>
          </div>
        ) : error || !event ? (
          <div className="mt-12 text-center">
            <CalendarDays className="w-12 h-12 text-gray-300 mx-auto" />
            <p className="text-lg font-semibold text-gray-700 mt-4">{error || "Event not found"}</p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-600/25 mt-6"
            >
              Return Home
            </Link>
          </div>
        ) : (
          <article className="mt-8">
            {event.thumbnail && (
              <div className="photo-mount rounded-3xl animate-fade-up">
                <img src={fileUrl(event.thumbnail)} alt={event.title} decoding="async" className="w-full h-64 sm:h-[26rem] object-cover rounded-2xl" />
              </div>
            )}

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight mt-10">{event.title}</h1>

            {event.createdAt && (
              <p className="inline-flex items-center gap-2 text-sm text-gray-500 mt-3">
                <CalendarDays className="w-4 h-4 text-indigo-500" />
                Published <time dateTime={event.createdAt}>{bdDateLong(event.createdAt)}</time>
              </p>
            )}

            {event.description ? (
              <p className="text-gray-600 text-base sm:text-lg leading-relaxed mt-6 pt-6 border-t border-gray-100 whitespace-pre-line">{event.description}</p>
            ) : (
              <p className="text-gray-400 mt-5">No description added for this event.</p>
            )}

            {event.morePhotos?.length > 0 && (
              <div className="mt-10">
                <h2 className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-gray-900"><span className="w-1 h-5 rounded-full bg-indigo-600" aria-hidden="true" />Event Gallery</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-5">
                  {event.morePhotos.map((photo, i) => (
                    <div key={photo} className="rounded-2xl overflow-hidden ring-1 ring-gray-200/70 shadow-sm hover:shadow-lg transition-shadow duration-300">
                      <img src={fileUrl(photo)} alt={`${event.title} photo ${i + 1}`} loading="lazy" className="w-full aspect-square object-cover hover:scale-105 transition-transform duration-500" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-12 text-center">
              <Link
                to="/"
                className="group inline-flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-600/25 active:scale-[0.98]"
              >
                Back to Home
              </Link>
            </div>
          </article>
        )}
      </main>

      <footer className="relative bg-gray-950 text-gray-400 pt-8 pb-24 px-6 mt-auto">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.05] geo-gold" aria-hidden="true" />
        <div className="relative max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Al Bayan Institute" className="w-8 h-8 object-contain" />
            <span className="text-sm font-semibold text-white">Al Bayan Institute</span>
          </div>
          <p className="text-xs">&copy; {bdYear()} Al Bayan Institute. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}