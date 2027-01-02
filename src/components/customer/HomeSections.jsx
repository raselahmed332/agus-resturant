import { ArrowRight, Quote, Sparkles } from 'lucide-react'
import { HeroSlider } from './HeroSlider'
import { FoodCard } from './FoodCard'
import { BranchCard } from './BranchCard'
import { AppLink, SectionHeading } from './common'
import { cn } from '../../lib/utils'

export function HeroSection({ content }) {
  return <HeroSlider slides={content.hero.slides} />
}

export function SignatureSection({ content }) {
  const data = content.signature
  const foodsById = new Map(content.foods.map((food) => [food.id, food]))
  const activeCategoryIds = new Set(
    content.categories.filter((category) => category.active !== false).map((category) => category.id),
  )
  const categoryNameById = new Map(content.categories.map((category) => [category.id, category.nameEn]))
  const items = (data.foodIds || [])
    .map((id) => foodsById.get(id))
    .filter((food) => food && food.active !== false && activeCategoryIds.has(food.categoryId))
    .slice(0, Number(data.maxItems) || 6)

  if (!items.length) return null

  return (
    <section className="section-space bg-background" id="signature">
      <div className="site-container">
        <SectionHeading
          kickerEn={data.kickerEn}
          kickerAr={data.kickerAr}
          titleEn={data.headingEn}
          titleAr={data.headingAr}
          descriptionEn={data.descriptionEn}
          descriptionAr={data.descriptionAr}
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((food) => (
            <FoodCard key={food.id} food={food} showCategory categoryName={categoryNameById.get(food.categoryId)} />
          ))}
        </div>
        <div className="mt-10 text-center">
          <AppLink
            href="/menu"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-7 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            View Full Menu
            <ArrowRight className="h-4 w-4" />
          </AppLink>
        </div>
      </div>
    </section>
  )
}

export function AboutSection({ content }) {
  const data = content.about
  return (
    <section id="about" className="section-space scroll-mt-24 bg-surface">
      <div className="site-container grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative">
          <div className="absolute -left-3 -top-3 hidden h-full w-full rounded-2xl border border-primary/20 sm:block" />
          <div className="relative overflow-hidden rounded-2xl">
            <img
              src={data.image}
              alt="AGUS kitchen craftsmanship"
              loading="lazy"
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-[4/5] w-full object-cover sm:aspect-[5/4] lg:aspect-[4/5]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
          </div>
          <div className="absolute -bottom-5 right-5 hidden items-center gap-2 rounded-xl bg-card px-4 py-3 shadow-lift sm:flex">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold tracking-wide text-foreground">Crafted daily</span>
          </div>
        </div>

        <div>
          <p className="eyebrow">{data.kickerEn}</p>
          <h2 className="mt-3 text-balance font-display text-3xl font-semibold leading-tight text-foreground sm:text-4xl lg:text-[44px]">
            {data.headingEn}
          </h2>
          <p lang="ar" dir="rtl" className="arabic mt-2 text-right text-xl font-semibold text-foreground/75 sm:text-2xl">
            {data.headingAr}
          </p>
          <p className="mt-5 text-pretty text-sm leading-7 font-normal text-[#383838] dark:text-[#d9d9d9] sm:text-[15px]">{data.descriptionEn}</p>
          <p lang="ar" dir="rtl" className="arabic mt-3 text-right text-sm leading-8 font-normal text-[#383838] dark:text-[#d9d9d9]">
            {data.descriptionAr}
          </p>
          <div className="mt-7">
            <AppLink
              href={data.buttonLink || '/menu'}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover"
            >
              {data.buttonTextEn || 'Discover Our Story'}
              {data.buttonTextAr ? (
                <span lang="ar" dir="rtl" className="arabic text-[13px] opacity-85">
                  {data.buttonTextAr}
                </span>
              ) : null}
              <ArrowRight className="h-4 w-4" />
            </AppLink>
          </div>
        </div>
      </div>
    </section>
  )
}

export function BranchesSection({ content }) {
  const data = content.branches
  const byId = new Map(content.branchesList.map((branch) => [branch.id, branch]))
  const branches = (data.branchIds || [])
    .map((id) => byId.get(id))
    .filter((branch) => branch && branch.active)

  return (
    <section id="branches" className="section-space scroll-mt-24 bg-background">
      <div className="site-container">
        <SectionHeading
          kickerEn={data.kickerEn}
          kickerAr={data.kickerAr}
          titleEn={data.headingEn}
          titleAr={data.headingAr}
          descriptionEn={data.descriptionEn}
          descriptionAr={data.descriptionAr}
        />
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3 [&>*:last-child:nth-child(odd)]:md:col-span-2 [&>*:last-child:nth-child(odd)]:lg:col-span-1">
          {branches.map((branch) => (
            <BranchCard key={branch.id} branch={branch} />
          ))}
        </div>
      </div>
    </section>
  )
}

export function CtaSection({ section }) {
  const data = section.data || {}
  return (
    <section className="section-space bg-surface">
      <div className="site-container">
        <div className="relative overflow-hidden rounded-3xl bg-[#171313] px-6 py-12 text-white sm:px-10 md:px-14 md:py-16">
          {data.image ? (
            <img
              src={data.image}
              alt=""
              loading="lazy"
              sizes="100vw"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent" />
          <div className="relative max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#E52B48]">
              {data.kickerEn || 'Seasonal'}
            </p>
            <h2 className="mt-3 text-balance font-display text-3xl font-semibold leading-tight sm:text-4xl">
              {data.headingEn || 'A table worth slowing down for'}
            </h2>
            <p lang="ar" dir="rtl" className="arabic mt-2 text-right text-lg font-semibold text-white/80">
              {data.headingAr || 'طاولة تستحق التوقف عندها'}
            </p>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/65">{data.descriptionEn}</p>
            {data.descriptionAr ? (
              <p lang="ar" dir="rtl" className="arabic mt-2 max-w-xl text-right text-sm leading-7 text-white/55">
                {data.descriptionAr}
              </p>
            ) : null}
            <AppLink
              href={data.buttonLink || '/menu'}
              className="mt-7 inline-flex h-11 min-h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover focus-ring"
            >
              {data.buttonTextEn || 'Explore Menu'}
              {data.buttonTextAr ? (
                <span lang="ar" dir="rtl" className="arabic text-[13px] opacity-85">
                  {data.buttonTextAr}
                </span>
              ) : null}
              <ArrowRight className="h-4 w-4" />
            </AppLink>
          </div>
        </div>
      </div>
    </section>
  )
}

export function QuoteSection({ section }) {
  const data = section.data || {}
  const hasImage = Boolean(data.image)

  return (
    <section id="quote" className="section-space bg-background">
      <div className="site-container">
        <div
          className={cn(
            'mx-auto max-w-5xl',
            hasImage
              ? 'grid items-center gap-8 md:grid-cols-[0.9fr_1.1fr] md:gap-12'
              : 'max-w-3xl text-center',
          )}
        >
          {hasImage ? (
            <div className="relative overflow-hidden rounded-2xl shadow-soft">
              <img
                src={data.image}
                alt=""
                loading="lazy"
                sizes="(min-width: 768px) 45vw, 100vw"
                className="aspect-[4/3] w-full object-cover md:aspect-[5/6]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            </div>
          ) : null}

          <div className={hasImage ? 'text-left' : ''}>
            <Quote className={cn('h-8 w-8 text-primary/40', !hasImage && 'mx-auto')} />
            <blockquote className="mt-5 text-balance font-display text-2xl font-medium leading-snug text-foreground sm:text-3xl md:text-4xl">
              “{data.quoteEn || 'Simplicity, prepared with care, is the truest luxury.'}”
            </blockquote>
            {data.quoteAr ? (
              <p lang="ar" dir="rtl" className="arabic mt-4 text-right text-lg leading-8 font-normal text-[#383838] dark:text-[#d9d9d9]">
                «{data.quoteAr}»
              </p>
            ) : null}
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
              {data.author || 'The AGUS Kitchen'}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
