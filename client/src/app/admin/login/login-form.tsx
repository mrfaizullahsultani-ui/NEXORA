"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signInAdmin } from "../actions";
import styles from "./login.module.css";

export default function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(signInAdmin, {
    error: null,
  });
  const [showPassword, setShowPassword] = useState(false);
  const searchParams = useSearchParams();
  const reason = searchParams.get("error");

  const routeError =
    reason === "unauthorized"
      ? "This account is not authorized for admin access."
      : null;
  const isLoginRequired = reason === "login_required";
  const errorMessage = state.error || routeError;

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <aside className={styles.brandPanel}>
          <Link href="/" className={styles.logo} aria-label="NEXORA home">
            NEXORA<span>.</span>
          </Link>

          <div className={styles.brandCopy}>
            <p className={styles.eyebrow}>PRIVATE ADMIN PORTAL</p>
            <h1>
              Thoughtful
              <br />
              commerce starts here.
            </h1>
            <p className={styles.description}>
              A secure space to manage the NEXORA store, products, and orders.
            </p>
          </div>

          <p className={styles.brandFooter}>
            AUTHORIZED ADMINISTRATORS ONLY
          </p>
        </aside>

        <section className={styles.formPanel} aria-labelledby="login-heading">
          <Link href="/" className={styles.mobileLogo} aria-label="NEXORA home">
            NEXORA<span>.</span>
          </Link>

          <div className={styles.formContent}>
            <p className={styles.formEyebrow}>ADMINISTRATOR ACCESS</p>
            <h2 id="login-heading" className={styles.heading}>
              Welcome back.
            </h2>
            <p className={styles.intro}>
              Sign in with your authorized administrator account.
            </p>

            {isLoginRequired && !errorMessage && (
              <p className={styles.notice} role="status">
                Please sign in to continue to the admin dashboard.
              </p>
            )}

            {errorMessage && (
              <p className={styles.error} role="alert">
                {errorMessage}
              </p>
            )}

            <form action={formAction} className={styles.form}>
              <div className={styles.field}>
                <label htmlFor="admin-email">Email address</label>
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                  placeholder="you@example.com"
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="admin-password">Password</label>
                <div className={styles.passwordField}>
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className={styles.passwordToggle}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className={styles.submitButton}
              >
                {isPending ? "Verifying..." : "Sign in securely"}
              </button>
            </form>

            <p className={styles.securityNote}>
              Access is restricted to the designated NEXORA administrator.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
