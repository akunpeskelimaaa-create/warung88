"use client";

import { useActionState } from "react";
import { masukAction } from "@/app/admin/login/actions";

export function FormLogin() {
  const [status, formAction, pending] = useActionState(masukAction, null);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div className="space-y-1">
        <label htmlFor="email" className="block text-isi font-bold text-tinta">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={200}
          aria-describedby={status ? "galat-login" : undefined}
          className="min-h-11 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta"
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="password"
          className="block text-isi font-bold text-tinta"
        >
          Kata sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={200}
          aria-describedby={status ? "galat-login" : undefined}
          className="min-h-11 w-full rounded-[2px] border border-garis-kontrol bg-putih px-3 py-2 text-isi text-tinta"
        />
      </div>

      {status ? (
        <p
          id="galat-login"
          role="alert"
          className="rounded-[2px] border border-kayu bg-kertas px-3 py-2 text-isi text-kayu"
        >
          {status.pesan}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-[2px] bg-rumput px-4 py-2 text-isi font-bold text-putih hover:bg-rumput-gelap disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
