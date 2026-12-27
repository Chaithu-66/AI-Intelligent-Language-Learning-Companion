
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SupabaseTest() {
  const [status, setStatus] = useState("Checking connection...");
  const [details, setDetails] = useState("");

  useEffect(() => {
    async function checkConnection() {
      try {
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

        if (!url || !key) {
          setStatus("Configuration missing");
          setDetails("Check your .env.local file.");
          return;
        }

        const response = await fetch(`${url}/auth/v1/health`, {
          method: "GET",
          headers: {
            apikey: key,
          },
        });

        if (response.ok) {
          setStatus("Supabase connected successfully!");
          setDetails("Your application can reach Supabase.");
        } else {
          setStatus("Supabase responded with an error");
          setDetails(`HTTP status: ${response.status}`);
        }
      } catch (error) {
        setStatus("Connection failed");
        setDetails(
          error instanceof Error ? error.message : "Unknown error"
        );
      }
    }

    checkConnection();
  }, []);

  return (
    <main className="min-h-screen bg-gray-100 p-8 text-gray-900">
      <div className="mx-auto max-w-xl rounded-2xl bg-white p-8 shadow">
        <h1 className="text-2xl font-bold">
          Supabase Connection Test
        </h1>

        <p className="mt-6 font-semibold">{status}</p>
        <p className="mt-2 text-gray-600">{details}</p>
      </div>
    </main>
  );
}
