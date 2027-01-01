import { Link } from 'react-router-dom'
import { Facebook, Instagram, Mail, MapPin, Music2, Phone, Twitter } from 'lucide-react'
import { BrandLogo } from '../brand/BrandLogo'
import { usePublicContent } from '../../store/AppStore'
import { AppLink } from './common'
import { mailtoHref, safeAppHref, safeHttpsUrl, telHref } from '../../lib/storage'

const socialIcons = {
  instagram: Instagram,
  x: Twitter,
  twitter: Twitter,
  facebook: Facebook,
  tiktok: Music2,
}

export function SiteFooter() {
  const content = usePublicContent()
  const footer = content.footer || {}
  const contact = footer.contact || {}
  const phoneHref = telHref(contact.phone)
  const emailHref = mailtoHref(contact.email)
  // Admin-typed hrefs are untrusted: socials must be https, quick links go
  // through safeAppHref before AppLink (internal/https/tel/mailto/anchor).
  const socials = (footer.socials || [])
    .filter((item) => item.active)
    .map((item) => ({ ...item, href: safeHttpsUrl(item.href) }))
    .filter((item) => item.href)
  const quickLinks = (footer.quickLinks || []).filter((item) => item.active)

  return (
    <footer id="contact" className="bg-[#171313] text-white">
      <div className="site-container py-14 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1fr]">
          <div>
            <Link to="/" className="inline-flex focus-ring" aria-label="AGUS Restaurant home">
              <BrandLogo src={content.settings.logo || footer.logo} forceDark className="h-12" />
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-6 text-white/65">{footer.taglineEn}</p>
            <p className="arabic mt-2 max-w-xs text-right text-sm leading-7 text-white/55">
              {footer.taglineAr}
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#E52B48]">Quick Links</h3>
            <ul className="mt-4 space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.id}>
                  <AppLink
                    href={safeAppHref(link.href)}
                    className="text-sm text-white/70 transition hover:text-white"
                  >
                    {link.labelEn}
                  </AppLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#E52B48]">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              {contact.phone ? (
                <li>
                  {phoneHref ? (
                    <a href={phoneHref} className="flex items-start gap-2.5 transition hover:text-white">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                      <span dir="ltr">{contact.phone}</span>
                    </a>
                  ) : (
                    <span className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                      <span dir="ltr">{contact.phone}</span>
                    </span>
                  )}
                </li>
              ) : null}
              {contact.email ? (
                <li>
                  {emailHref ? (
                    <a href={emailHref} className="flex items-start gap-2.5 transition hover:text-white">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                      <span className="break-all">{contact.email}</span>
                    </a>
                  ) : (
                    <span className="flex items-start gap-2.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                      <span className="break-all">{contact.email}</span>
                    </span>
                  )}
                </li>
              ) : null}
              {contact.addressEn ? (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                  <span>{contact.addressEn}</span>
                </li>
              ) : null}
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#E52B48]">Follow Us</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.map((social) => {
                const Icon = socialIcons[String(social.platform).toLowerCase()] || Instagram
                return (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label || social.platform || 'Social link'}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#E52B48] hover:bg-[#B5122B] hover:text-white"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                )
              })}
            </div>
            <p className="arabic mt-6 text-right text-xs leading-6 text-white/45">{contact.addressAr}</p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>{footer.copyrightEn}</p>
          <p className="arabic text-right">{footer.copyrightAr}</p>
        </div>
      </div>
    </footer>
  )
}
