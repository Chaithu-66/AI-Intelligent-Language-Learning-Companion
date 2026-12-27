
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const PROFILE_KEY = "language-companion-profile";

type ProfileSettings = {
  displayName: string;
  targetLanguage: string;
  difficulty: string;
};

const defaultProfile: ProfileSettings = {
  displayName: "",
  targetLanguage: "English",
  difficulty: "Beginner",
};

const languages = [
  "English",
  "Hindi",
  "Kannada",
  "Telugu",
  "Tamil",
  "French",
  "Spanish",
  "German",
];

const difficulties = ["Beginner", "Intermediate", "Advanced"];

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] =
    useState<ProfileSettings>(defaultProfile);

  const [savedMessage, setSavedMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) throw authError;

        if (user) {
          const { data, error } = await supabase
            .from("profiles")
            .select("display_name, target_language, difficulty")
            .eq("id", user.id)
            .maybeSingle();

          if (error) throw error;

          if (data && active) {
            const loadedProfile: ProfileSettings = {
              displayName: data.display_name ?? "",
              targetLanguage: languages.includes(data.target_language)
                ? data.target_language
                : "English",
              difficulty: difficulties.includes(data.difficulty)
                ? data.difficulty
                : "Beginner",
            };

            setProfile(loadedProfile);
            localStorage.setItem(
              PROFILE_KEY,
              JSON.stringify(loadedProfile)
            );
          } else if (active) {
            loadLocalProfile();
          }
        } else if (active) {
          loadLocalProfile();
        }
      } catch (error) {
        console.error("Could not load profile from Supabase:", error);

        if (active) loadLocalProfile();
      } finally {
        if (active) setReady(true);
      }
    }

    function loadLocalProfile() {
      try {
        const saved = localStorage.getItem(PROFILE_KEY);

        if (saved) {
          const data = JSON.parse(saved);

          setProfile({
            displayName:
              typeof data.displayName === "string"
                ? data.displayName
                : "",
            targetLanguage: languages.includes(data.targetLanguage)
              ? data.targetLanguage
              : "English",
            difficulty: difficulties.includes(data.difficulty)
              ? data.difficulty
              : "Beginner",
          });
        }
      } catch (error) {
        console.error("Could not load local profile:", error);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setSavedMessage("");

    const cleanedProfile: ProfileSettings = {
      displayName: profile.displayName.trim(),
      targetLanguage: profile.targetLanguage,
      difficulty: profile.difficulty,
    };

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (user) {
        const { error } = await supabase
          .from("profiles")
          .upsert(
            {
              id: user.id,
              display_name: cleanedProfile.displayName,
              target_language: cleanedProfile.targetLanguage,
              difficulty: cleanedProfile.difficulty,
            },
            { onConflict: "id" }
          );

        if (error) throw error;
      }

      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(cleanedProfile)
      );

      setProfile(cleanedProfile);

      setSavedMessage(
        user
          ? "Your profile has been saved to Supabase! ✓"
          : "Your profile settings have been saved on this device! ✓"
      );

      window.dispatchEvent(new Event("profile-settings-updated"));
    } catch (error) {
      console.error("Could not save profile:", error);

      setSavedMessage(
        "Could not save your profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    const confirmed = window.confirm(
      "Reset your profile settings to the defaults?"
    );

    if (!confirmed || saving) return;

    setSaving(true);
    setSavedMessage("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (user) {
        const { error } = await supabase
          .from("profiles")
          .upsert(
            {
              id: user.id,
              display_name: defaultProfile.displayName,
              target_language: defaultProfile.targetLanguage,
              difficulty: defaultProfile.difficulty,
            },
            { onConflict: "id" }
          );

        if (error) throw error;
      }

      setProfile(defaultProfile);

      localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify(defaultProfile)
      );

      setSavedMessage("Profile settings reset successfully.");

      window.dispatchEvent(new Event("profile-settings-updated"));
    } catch (error) {
      console.error("Could not reset profile:", error);
      setSavedMessage("Could not reset your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-indigo-50 text-gray-900">
        Loading your profile...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-4 py-10 text-gray-900 md:px-8">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-indigo-600">
              PERSONALIZE YOUR EXPERIENCE
            </p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">
              👤 Profile & Settings
            </h1>
            <p className="mt-2 text-gray-600">
              Make your language learning experience your own.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="rounded-xl border border-gray-200 bg-white px-4 py-3 font-semibold hover:bg-gray-50"
          >
            ← Dashboard
          </button>
        </header>

        <section className="mb-6 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm md:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-3xl">
              👤
            </div>

            <div>
              <h2 className="text-xl font-bold">
                {profile.displayName || "Your Learning Profile"}
              </h2>
              <p className="text-sm text-gray-500">
                Personal learning preferences
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-6">
            <div>
              <label
                htmlFor="displayName"
                className="mb-2 block font-semibold"
              >
                Display Name
              </label>

              <input
                id="displayName"
                type="text"
                maxLength={50}
                value={profile.displayName}
                onChange={(event) => {
                  setProfile({
                    ...profile,
                    displayName: event.target.value,
                  });
                  setSavedMessage("");
                }}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <p className="mt-2 text-sm text-gray-500">
                Your display name is saved with your profile.
              </p>
            </div>

            <div>
              <label
                htmlFor="targetLanguage"
                className="mb-2 block font-semibold"
              >
                Target Language
              </label>

              <select
                id="targetLanguage"
                value={profile.targetLanguage}
                onChange={(event) => {
                  setProfile({
                    ...profile,
                    targetLanguage: event.target.value,
                  });
                  setSavedMessage("");
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                {languages.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </select>

              <p className="mt-2 text-sm text-gray-500">
                Choose the language you want to practise.
              </p>
            </div>

            <div>
              <label
                htmlFor="difficulty"
                className="mb-2 block font-semibold"
              >
                Learning Difficulty
              </label>

              <select
                id="difficulty"
                value={profile.difficulty}
                onChange={(event) => {
                  setProfile({
                    ...profile,
                    difficulty: event.target.value,
                  });
                  setSavedMessage("");
                }}
                className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                {difficulties.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {difficulty}
                  </option>
                ))}
              </select>

              <p className="mt-2 text-sm text-gray-500">
                Select the level that suits your current skills.
              </p>
            </div>

            {savedMessage && (
              <p
                role="status"
                className="rounded-xl bg-indigo-50 p-3 text-sm font-medium text-indigo-700"
              >
                {savedMessage}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Settings"}
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={saving}
                className="rounded-xl border border-gray-300 px-6 py-3 font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Reset Settings
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-purple-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold">Your Learning Plan</h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-indigo-50 p-4">
              <p className="text-sm text-gray-600">Target Language</p>
              <p className="mt-1 font-bold text-indigo-700">
                {profile.targetLanguage}
              </p>
            </div>

            <div className="rounded-xl bg-purple-50 p-4">
              <p className="text-sm text-gray-600">Difficulty Level</p>
              <p className="mt-1 font-bold text-purple-700">
                {profile.difficulty}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push("/ai-chat")}
            className="mt-5 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700"
          >
            Practise with AI →
          </button>
        </section>
      </div>
    </main>
  );
}
