import { Link } from 'react-router-dom'
import { Facebook, Instagram, Mail, MapPin, Music2, Phone, Twitter } from 'lucide-react'
import { BrandLogo } from '../brand/BrandLogo'
import { usePublicContent } from '../../store/AppStore'

const socialIcons = {
  instagram: Instagram,
  x: Twitter,
  twitter: Twitter,
  facebook: Facebook,
  tiktok: Music2,
}

export function SiteFooter() {
  const content = usePublicContent()
  const footer = content.footer
  const socials = (footer.socials || []).filter((item) => item.active)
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
                  <Link to={link.href} className="text-sm text-white/70 transition hover:text-white">
                    {link.labelEn}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#E52B48]">Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/70">
              <li>
                <a
                  href={`tel:${String(footer.contact.phone).replace(/\s/g, '')}`}
                  className="flex items-start gap-2.5 transition hover:text-white"
                >
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                  <span dir="ltr">{footer.contact.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${footer.contact.email}`}
                  className="flex items-start gap-2.5 transition hover:text-white"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                  <span className="break-all">{footer.contact.email}</span>
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E52B48]" />
                <span>{footer.contact.addressEn}</span>
              </li>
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
                    aria-label={social.label}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#E52B48] hover:bg-[#B5122B] hover:text-white"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                )
              })}
            </div>
            <p className="arabic mt-6 text-right text-xs leading-6 text-white/45">{footer.contact.addressAr}</p>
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
