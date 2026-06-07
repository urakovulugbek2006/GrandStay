"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

export default function GuestRegisterPage() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });
  const [loading, setLoading] = useState(false);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      await authApi.registerClient({
        email: form.email,
        password: form.password,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
      });
      // auto sign-in after registering
      const user = await authApi.login({
        email: form.email,
        password: form.password,
      });
      setUser(user);
      toast.success("Account created — welcome!");
      router.push("/guest/rooms");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-5 py-12">
      <div className="mb-8">
        <h1 className="font-serif text-3xl text-white">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">
          It takes a moment — then you can book and order right away.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label>First name</label>
            <input value={form.firstName} onChange={update("firstName")} required />
          </div>
          <div>
            <label>Last name</label>
            <input value={form.lastName} onChange={update("lastName")} required />
          </div>
        </div>
        <div>
          <label>Email</label>
          <input
            type="email"
            value={form.email}
            onChange={update("email")}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label>Phone</label>
          <input
            type="tel"
            value={form.phone}
            onChange={update("phone")}
            placeholder="+1-555-0000"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label>Password</label>
            <input
              type="password"
              value={form.password}
              onChange={update("password")}
              minLength={8}
              required
            />
          </div>
          <div>
            <label>Confirm</label>
            <input
              type="password"
              value={form.confirm}
              onChange={update("confirm")}
              minLength={8}
              required
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-gold-500 py-3 text-sm font-bold uppercase tracking-widest text-navy-900 transition-colors hover:bg-gold-400 disabled:opacity-50"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/guest/login" className="text-gold-400 hover:text-gold-300">
          Sign in
        </Link>
      </p>
    </div>
  );
}
