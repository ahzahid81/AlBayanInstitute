import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
const logo = "/AlBayanLogo.png";
import { ArrowLeft, ChevronRight, CalendarDays, Loader2 } from "lucide-react";
import { bdYear } from "../../utils/bdTime";
import SEO from "../../components/SEO";
import { SITE_URL, absoluteUrl } from "../../seo/config";
import { fileUrl } from "../../components/ui";

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/events")
      .then((res) => setEvents(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const jsonLd = events?.length
    ? [
        {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Events & Activities | Al Bayan Institute",
          url: `${SITE_URL}/events`,
          isPartOf: { "@id": `${SITE_URL}/#website` },
        },
        {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Al Bayan Institute Events",
          itemListElement: events.map((event, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: event.title,
            url: `${SITE_URL}/events/${event._id}`,
          })),
        },
      ]
    : undefined;

  return (
    <div className="relative min-h-screen bg-gray-50 flex flex-col">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] bg-gradient-to-b from-indigo-50/90 via-gray-50/60 to-transparent" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]"
        style={{ backgroundImage: "radial-gradient(circle at 1px 1px, rgb(184 32 37 / 0.18) 1px, transparent 0)", backgroundSize: "26px 26px" }}
        aria-hidden="true"
      />
      <SEO
        title="School Events & Activities"
        description="Every celebration, competition and milestone at Al Bayan Institute — school events and activities in one place."
        keywords="Al Bayan Institute events, school activities Sylhet, Al Bayan Institute school events, school celebrations Sylhet"
        url={`${SITE_URL}/events`}
        image={
          events?.length && events[0]?.thumbnail
            ? absoluteUrl(events[0].thumbnail)
            : undefined
        }
        imageAlt={events?.length ? events[0].title : undefined}
        jsonLd={jsonLd}
      />

      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl border-b border-gray-200/70 shadow-[0_6px_24px_-16px_rgb(28_26_24/0.2)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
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

      <main className="relative max-w-7xl mx-auto w-full px-4 sm:px-6 py-10 flex-1">
        <Link
          to="/"
          className="group inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" /> Back to Home
        </Link>

        <div className="text-center my-10">
          <h3 className="inline-flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-[0.16em]">What's Happening</h3>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 mt-3">All Events</h1>
          <p className="text-gray-500 mt-3 max-w-2xl mx-auto text-sm leading-relaxed">
            Every celebration, competition and milestone — all in one place.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
            <p className="text-sm text-gray-400 mt-4">Loading events...</p>
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
            <CalendarDays className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-base font-semibold text-gray-700 mt-4">No events yet</p>
            <p className="text-sm text-gray-400 mt-1">Check back soon — new events are on the way.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <article key={event._id} className="flex flex-col">
                <Link
                  to={`/events/${event._id}`}
                  className="card-glow group bg-white rounded-2xl border border-gray-200/70 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition duration-300 flex flex-col flex-1"
                >
                <div className="aspect-video bg-gray-100 overflow-hidden">
                  {event.thumbnail ? (
                    <img
                      src={fileUrl(event.thumbnail)}
                      alt={event.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-700 via-indigo-800 to-purple-950">
                        <span className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, #fcd34d 1px, transparent 0)", backgroundSize: "18px 18px" }} aria-hidden="true" />
                      <span className="relative text-5xl font-black text-amber-300/80">{event.title?.charAt(0)?.toUpperCase() || "?"}</span>
                    </div>
                  )}
                </div>
                <div className="p-5 flex flex-col gap-3 flex-1">
                  <h2 className="font-bold text-gray-900 leading-snug group-hover:text-indigo-600 transition line-clamp-2">
                    {event.title}
                  </h2>
                  <p className="text-sm text-gray-500 leading-relaxed line-clamp-3 flex-1">
                    {event.description || "Click to read more about this event."}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 mt-1">
                    See More
                    <ChevronRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="relative bg-gray-950 text-gray-400 py-8 px-6">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-500/60 to-transparent" />
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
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