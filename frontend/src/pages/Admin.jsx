import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import Minesweeper from "../components/Minesweeper";

const inputClass =
  "w-full border border-gray-300 rounded-[5px] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#3212a5] bg-white";

function Admin() {
  const navigate = useNavigate();
  const [testimonials, setTestimonials] = useState([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadTestimonials = async () => {
    try {
      const result = await api.getTestimonials();
      setTestimonials(result.testimonials);
    } catch {
      navigate("/", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTestimonials();
  }, []);

  const resetForm = () => {
    setName("");
    setMessage("");
    setEditingId(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    const data = { name: name.trim(), message: message.trim() };

    try {
      if (editingId) {
        await api.updateTestimonial(editingId, data);
        setNotice("Testimonial updated successfully.");
      } else {
        await api.addTestimonial(data);
        setNotice("Testimonial added successfully.");
      }
      resetForm();
      await loadTestimonials();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (t) => {
    setEditingId(t.id);
    setName(t.name);
    setMessage(t.message);
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this testimonial?"))
      return;
    setError("");
    setNotice("");
    try {
      await api.deleteTestimonial(id);
      setTestimonials((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      setNotice("Testimonial deleted successfully.");
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-[#0f065e]">
        <p>Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <section className="py-12">
      <div className="w-[90%] max-w-[1100px] mx-auto">
        <div className="mb-10 text-center">
          <h1 className="text-[2em] font-bold text-[#0f065e]">
            Admin Dashboard
          </h1>
          <p className="text-[#1b2d5f]/70 mt-2">
            Manage customer testimonials for Patisserie Plain.
          </p>
          <div className="mt-5">
            <Minesweeper />
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className="bg-[#20e4a9]/20 text-[#0b5c47] p-4 rounded-[5px] mb-6 border-l-4 border-[#20e4a9]"
          >
            {notice}
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="bg-red-50 text-red-700 p-4 rounded-[5px] mb-6 border-l-4 border-red-500"
          >
            {error}
          </div>
        )}

        {/* Form */}
        <div className="bg-[#f2f0ec] p-6 md:p-8 rounded-[5px] shadow-[0_2px_5px_rgba(0,0,0,0.1)] mb-10">
          <h2 className="text-[1.5em] font-bold border-b-2 border-[#1b2d5f] pb-[0.5em] mb-6 text-[#3212a5]">
            {editingId ? "Update Testimonial" : "Add New Testimonial"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="testimonialName" className="block font-bold mb-2">
                Customer Name
              </label>
              <input
                id="testimonialName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                required
                className={inputClass}
                placeholder="Enter customer name"
              />
            </div>

            <div>
              <label
                htmlFor="testimonialMessage"
                className="block font-bold mb-2"
              >
                Testimonial Message
              </label>
              <textarea
                id="testimonialMessage"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={500}
                rows="4"
                required
                className={`${inputClass} resize-y`}
                placeholder="Enter customer testimonial"
              />
              <p className="text-gray-500 text-xs text-right mt-1">
                {message.length}/500 characters
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-indigo-800 hover:bg-[#70059b] text-white font-semibold px-6 py-3 rounded transition-colors"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Testimonial"
                    : "Add Testimonial"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-white border border-[#3212a5] text-[#3212a5] hover:bg-[#3212a5] hover:text-white px-6 py-3 rounded transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* List */}
        <div className="bg-indigo-800 p-6 md:p-8 rounded-[5px]">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <h2 className="text-2xl font-bold text-[#f4f4f4]">
              Customer Testimonials
            </h2>
            <span className="bg-[#0ac5e6] text-[#0f065e] font-bold px-4 py-1 rounded-full text-sm">
              {testimonials.length}{" "}
              {testimonials.length === 1 ? "Entry" : "Entries"}
            </span>
          </div>

          {testimonials.length === 0 ? (
            <div className="bg-white p-10 text-center text-gray-500 border-l-4 border-[#0ac5e6]">
              No testimonials available. Add your first testimonial above.
            </div>
          ) : (
            <div>
              {testimonials.map((t) => (
                <div
                  key={t.id}
                  className="mb-6 last:mb-0 p-4 border-l-4 border-[#0ac5e6] bg-white"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <p className="italic mb-2">"{t.message}"</p>
                      <p className="font-bold text-slate-800">- {t.name}</p>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEdit(t)}
                        className="border border-[#3212a5] text-[#3212a5] hover:bg-[#3212a5] hover:text-white px-4 py-2 rounded-[5px] font-semibold transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id)}
                        className="border border-red-600 text-red-600 hover:bg-red-600 hover:text-white px-4 py-2 rounded-[5px] font-semibold transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default Admin;
