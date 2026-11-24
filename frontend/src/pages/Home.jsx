import { useEffect, useState } from "react";
import { api } from "../lib/api";

function Home() {
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .getTestimonials()
      .then((result) => active && setTestimonials(result.testimonials))
      .catch(() => active && setError("Unable to load customer testimonials."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="bg-[url('/img/hero_5.png')] bg-white bg-cover bg-center bg-no-repeat py-[6em]">
        <div className="w-[90%] max-w-[1200px] mx-auto px-8 text-[#0f065e]">
          <h2 className="font-bold text-center text-[3em] mb-[0.5em]">
            Welcome to Patisserie Plain
          </h2>
          <p className="text-center text-[1.5em]">
            Experience the best cuisine in the city. Enjoy our signature dishes
            and refreshing ambience.
          </p>
        </div>
      </section>

      <section className="bg-indigo-800 py-12">
        <div className="w-[90%] max-w-[1200px] mx-auto">
          <h2 className="text-2xl font-bold text-center mb-6 text-[#f4f4f4]">
            Customer Testimonials
          </h2>

          {loading ? (
            <p className="text-center text-white/80">Loading testimonials...</p>
          ) : error ? (
            <p role="alert" className="text-center text-[#ffb4b4]">
              {error}
            </p>
          ) : testimonials.length === 0 ? (
            <p className="text-center text-white/80">
              No testimonials available yet.
            </p>
          ) : (
            <div>
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="mb-6 p-4 border-l-4 border-[#0ac5e6] bg-white"
                >
                  <p className="italic ml-8 mt-9">{t.message}</p>
                  <span className="block mt-2 font-bold text-right text-slate-800">
                    - {t.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

export default Home;
