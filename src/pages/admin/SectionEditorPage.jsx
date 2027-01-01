import { Link } from 'react-router-dom'
import { useParams } from 'react-router-dom'
import { ArrowLeft, LayoutTemplate } from 'lucide-react'
import { useStore } from '../../store/AppStore'
import { usePageMeta } from '../../lib/usePageMeta'
import { SectionEditorLayout } from '../../components/admin/editors/SectionEditorLayout'
import { HeaderEditor } from '../../components/admin/editors/HeaderEditor'
import { HeroEditor } from '../../components/admin/editors/HeroEditor'
import { SignatureEditor } from '../../components/admin/editors/SignatureEditor'
import { AboutEditor } from '../../components/admin/editors/AboutEditor'
import { BranchesEditor } from '../../components/admin/editors/BranchesEditor'
import { FooterEditor } from '../../components/admin/editors/FooterEditor'
import { CtaEditor } from '../../components/admin/editors/CtaEditor'
import { QuoteEditor } from '../../components/admin/editors/QuoteEditor'
import { EmptyState } from '../../components/ui/empty-state'

const editors = {
  header: {
    Component: HeaderEditor,
    title: 'Header & Navigation',
    description: 'Navigation labels and header utilities. The shared logo is edited in Website Settings.',
  },
  hero: {
    Component: HeroEditor,
    title: 'Hero Banner & Slider',
    description: 'Manage the homepage slider, bilingual headings, images and calls to action.',
  },
  signature: {
    Component: SignatureEditor,
    title: 'Signature Dishes',
    description: 'Choose featured dishes from the shared Digital Menu and arrange their order.',
  },
  about: {
    Component: AboutEditor,
    title: 'About AGUS',
    description: 'Edit the bilingual restaurant story, image and call to action.',
  },
  branches: {
    Component: BranchesEditor,
    title: 'Branches & Contact',
    description: 'Choose which branches appear, and edit their shared contact and map details.',
  },
  footer: {
    Component: FooterEditor,
    title: 'Footer',
    description: 'Footer tagline, quick links, contact details and social profiles. The logo is edited in Website Settings.',
  },
  cta: {
    Component: CtaEditor,
    title: 'Call to Action Banner',
    description: 'Edit this promotional banner independently from other homepage sections.',
  },
  quote: {
    Component: QuoteEditor,
    title: 'Editorial Quote',
    description: 'Edit the pull quote, attribution and optional image for this section.',
  },
}

export function SectionEditorPage() {
  const { sectionId } = useParams()
  const { working } = useStore()
  const section = working.homepageSections.find((item) => item.id === sectionId)
  const configured = section ? editors[section.type] : null
  usePageMeta(`${configured?.title || 'Section'} — AGUS Admin`)

  if (!section || !configured) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <EmptyState
          icon={LayoutTemplate}
          title="Section not found"
          description="This homepage section no longer exists in the draft or published content."
          action={
            <Link
              to="/admin/homepage"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Homepage Management
            </Link>
          }
        />
      </div>
    )
  }

  const { Component, title, description } = configured

  return (
    <SectionEditorLayout section={section} typeLabel={section.type} title={title} description={description}>
      <Component content={working} section={section} />
    </SectionEditorLayout>
  )
}
