import React from "react";
import { NavLink, Navigate, useParams } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { AppearanceSettingsSection } from "../components/settings/AppearanceSettingsSection";
import { ProfileSettingsSection } from "../components/settings/ProfileSettingsSection";
import { SecuritySettingsSection } from "../components/settings/SecuritySettingsSection";
import { TokensSettingsSection } from "../components/settings/TokensSettingsSection";
import { usePageMeta } from "../lib/pageMeta";
import "../styles/settings.css";

type SettingsSectionKey = "profile" | "security" | "tokens" | "appearance";

const SECTIONS: Array<{
  key: SettingsSectionKey;
  label: string;
  title: string;
  subtitle: string;
}> = [
  {
    key: "profile",
    label: "Profile",
    title: "Profile settings",
    subtitle:
      "Manage your public handle, bio, avatar URL, and email verification status.",
  },
  {
    key: "security",
    label: "Security and sessions",
    title: "Security and sessions",
    subtitle:
      "Inspect active refresh sessions, revoke devices, or request a password reset.",
  },
  {
    key: "tokens",
    label: "Access tokens",
    title: "Personal access tokens",
    subtitle:
      "Create scoped rsp_ tokens for the RepoSphere CLI and revoke old credentials.",
  },
  {
    key: "appearance",
    label: "Appearance",
    title: "Appearance",
    subtitle: "Switch between Obsidian Dark and Warm Stone Light themes.",
  },
];

export const SettingsPage: React.FC = () => {
  const { section } = useParams<{ section?: string }>();
  const activeKey: SettingsSectionKey | null =
    section === "profile" ||
    section === "security" ||
    section === "tokens" ||
    section === "appearance"
      ? section
      : !section
        ? "profile"
        : null;

  const activeMeta = SECTIONS.find((item) => item.key === activeKey) ?? {
    key: "profile" as const,
    label: "Profile",
    title: "Profile settings",
    subtitle:
      "Manage your public handle, bio, avatar URL, and email verification status.",
  };

  usePageMeta({
    title: `${activeMeta.title} • Settings`,
    description: activeMeta.subtitle,
  });

  if (!activeKey) {
    return <Navigate to="/settings/profile" replace />;
  }

  return (
    <AppShell>
      <main id="main-content" className="rs-page">
        <div className="rs-settings-layout">
          <nav className="rs-settings-subnav" aria-label="Settings sections">
            <div className="rs-mono-label" style={{ padding: "0 12px 6px" }}>
              SETTINGS
            </div>
            {SECTIONS.map((item) => (
              <NavLink
                key={item.key}
                to={`/settings/${item.key}`}
                className={({ isActive }) =>
                  `rs-settings-nav-link ${isActive ? "rs-settings-nav-link-active" : ""}`.trim()
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <section
            className="rs-settings-content"
            aria-labelledby="settings-section-title"
          >
            <header className="rs-settings-header">
              <div className="rs-mono-label">ACCOUNT SETTINGS</div>
              <h1 id="settings-section-title" className="rs-settings-title">
                {activeMeta.title}
              </h1>
              <p className="rs-settings-subtitle">{activeMeta.subtitle}</p>
            </header>

            {activeKey === "profile" ? <ProfileSettingsSection /> : null}
            {activeKey === "security" ? <SecuritySettingsSection /> : null}
            {activeKey === "tokens" ? <TokensSettingsSection /> : null}
            {activeKey === "appearance" ? <AppearanceSettingsSection /> : null}
          </section>
        </div>
      </main>
    </AppShell>
  );
};
