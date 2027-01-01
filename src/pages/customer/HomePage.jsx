import { usePublicContent } from '../../store/AppStore'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import {
  AboutSection,
  BranchesSection,
  CtaSection,
  HeroSection,
  QuoteSection,
  SignatureSection,
} from '../../components/customer/HomeSections'
import { EmptyState } from '../../components/ui/empty-state'
import { LayoutTemplate } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PromotionHighlights } from '../../components/customer/PromotionHighlights'

const renderers = {
  hero: HeroSection,
  signature: SignatureSection,
  about: AboutSection,
  branches: BranchesSection,
  cta: CtaSection,
  quote: QuoteSection,
}

export function HomePage() {
  const content = usePublicContent()
  const { previewDraft } = useStore()
  usePageMeta(content.settings.seoTitle, content.settings.metaDescription)

  const sections = [...content.homepageSections]
    .filter((section) => section.type !== 'header' && section.type !== 'footer')
    .sort((a, b) => a.order - b.order)

  const foodsById = Object.fromEntries((content.foods || []).map((food) => [food.id, food]))
  const hasActiveHero = sections.some((section) => section.active && section.type === 'hero')

  return (
    <div>
      {!hasActiveHero ? (
        <div className="site-container py-12">
          <PromotionHighlights packages={content.packages} foodsById={foodsById} place="home" />
        </div>
      ) : null}
      {sections.map((section) => {
        if (!section.active) return null
        const Renderer = renderers[section.type]
        if (!Renderer) return null
        return (
          <div key={section.id}>
            <Renderer section={section} content={content} />
            {section.type === 'hero' ? (
              <div className="site-container py-12 md:py-16">
                <PromotionHighlights packages={content.packages} foodsById={foodsById} place="home" />
              </div>
            ) : null}
          </div>
        )
      })}

      {sections.filter((section) => section.active).length === 0 ? (
        <div className="site-container py-24">
          <EmptyState
            icon={LayoutTemplate}
            title="No homepage sections are active"
            description="Activate a section from the Admin Panel and publish it to see it here."
            action={
              previewDraft ? (
                <Link
                  to="/admin/homepage"
                  className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white"
                >
                  Manage Homepage
                </Link>
              ) : null
            }
          />
        </div>
      ) : null}
    </div>
  )
}
