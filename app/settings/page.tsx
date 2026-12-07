
"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const supabase = createClient();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();

      if (error || !user) {
        router.replace("/login");
        return;
      }

      setUserId(user.id);
      setEmail(user.email || "");

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("display_name, avatar_url")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) {
        setMessage("Profiel kon niet geladen worden.");
      } else {
        setName(
          data?.display_name ||
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          ""
        );
        setAvatar(data?.avatar_url || "");
      }

      setLoading(false);
    }

    loadProfile();
  }, [router, supabase]);

  async function saveProfile() {
    if (!userId || !name.trim()) {
      setMessage("Vul eerst je naam in.");
      return;
    }

    setSaving(true);
    console.log("SAVE PROFILE GESTART", { userId, name });
    setMessage("");

    const { error } = await supabase.from("profiles").upsert(
      {
        id: userId,
        display_name: name.trim(),
        avatar_url: avatar || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (error) {
      setMessage("Opslaan mislukt: " + error.message);
    } else {
      setMessage("Je profiel is opgeslagen!");
    }

    setSaving(false);
  }

  async function uploadAvatar(file: File) {
    if (!userId) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Kies een afbeeldingsbestand.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Je foto mag maximaal 5 MB groot zijn.");
      return;
    }

    setUploading(true);
    setMessage("");

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `${userId}/avatar-${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("profile-photos")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      setMessage("Foto uploaden mislukt: " + uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage
      .from("profile-photos")
      .getPublicUrl(filePath);

    const photoUrl = data.publicUrl;

    const { error: saveError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        display_name: name.trim() || null,
        avatar_url: photoUrl,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (saveError) {
      setMessage("Foto is geüpload, maar opslaan is mislukt: " + saveError.message);
    } else {
      setAvatar(photoUrl);
      setMessage("Je profielfoto is bijgewerkt!");
    }

    setUploading(false);
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08070e] text-white">
        Instellingen laden...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#08070e] text-white">
      <div className="mx-auto max-w-6xl px-5 py-8">
        <header className="mb-10 flex items-center justify-between">
          <button
            onClick={() => router.push("/")}
            className="text-xl font-bold tracking-wide"
          >
            One<span className="text-violet-400">AI</span>
          </button>

          <button
            onClick={() => router.push("/")}
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/10"
          >
            ← Terug naar chat
          </button>
        </header>

        <div className="mb-8">
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="mt-2 text-sm text-white/45">
            Beheer je OneAI-account en voorkeuren.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-[230px_1fr]">
          <nav className="h-fit rounded-2xl border border-white/10 bg-white/[.04] p-3">
            <div className="mb-3 px-3 text-xs font-semibold tracking-widest text-white/35">
              INSTELLINGEN
            </div>

            <div className="rounded-xl bg-violet-500/20 px-3 py-3 text-sm text-violet-200">
              <span className="mr-3">👤</span>
              Profiel
            </div>
          </nav>

          <section className="rounded-2xl border border-white/10 bg-white/[.04] p-6 sm:p-8">
            <h2 className="text-xl font-semibold">Profiel</h2>
            <p className="mt-1 text-sm text-white/40">
              Pas je naam en profielfoto aan.
            </p>

            <div className="my-8 flex flex-wrap items-center gap-5">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-violet-300/30 bg-gradient-to-br from-violet-500 to-blue-600 text-3xl font-bold">
                {avatar ? (
                  <img
                    src={avatar}
                    alt="Profielfoto"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  name.charAt(0).toUpperCase() || "?"
                )}
              </div>

              <div>
                <div className="font-medium">Profielfoto</div>
                <p className="mt-1 text-xs text-white/40">
                  JPG, PNG of andere afbeeldingen. Maximaal 5 MB.
                </p>

                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="mt-3 rounded-xl border border-violet-300/30 bg-violet-500/15 px-4 py-2 text-sm text-violet-200 hover:bg-violet-500/25 disabled:opacity-50"
                >
                  {uploading ? "Uploaden..." : "Foto wijzigen"}
                </button>

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) uploadAvatar(file);
                    event.target.value = "";
                  }}
                />
              </div>
            </div>

            <div className="mb-6">
              <label className="mb-2 block text-sm font-medium">
                Naam
              </label>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={60}
                placeholder="Je naam"
                className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition focus:border-violet-400"
              />
            </div>

            <div className="mb-8">
              <label className="mb-2 block text-sm font-medium">
                E-mailadres
              </label>
              <input
                value={email}
                readOnly
                className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white/45 outline-none"
              />
              <p className="mt-2 text-xs text-white/35">
                Je e-mailadres wordt hier alleen weergegeven.
              </p>
            </div>

            <button
              onClick={saveProfile}
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3 text-sm font-semibold shadow-lg shadow-violet-900/20 hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Opslaan..." : "Wijzigingen opslaan"}
            </button>

            {message && (
              <p className="mt-4 text-sm text-violet-200">
                {message}
              </p>
            )}
          </section>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
          <span className="text-xs text-white/30">
            OneAI · Accountinstellingen
          </span>

          <button
            onClick={signOut}
            className="text-sm text-red-300 hover:text-red-200"
          >
            Uitloggen
          </button>
        </footer>
      </div>
    </main>
  );
}
