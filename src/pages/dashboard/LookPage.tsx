import { MenuView } from '@/components/menu/MenuView'
import { menuSections } from '@/components/menu/sections'
import { Button } from '@/components/ui/Button'
import { buttonClass } from '@/components/ui/buttonClass'
import { Input } from '@/components/ui/Field'
import { Phone } from '@/components/ui/Phone'
import { SaveBar } from '@/components/ui/SaveBar'
import { SwitchRow } from '@/components/ui/Switch'
import { getPlanLimits, limitMessage } from '@/config/planLimits'
import { DEMO_DISHES, demoSections } from '@/data/demo'
import { asPublic, useMyMenu } from '@/hooks/useMyMenu'
import { useMyRestaurant } from '@/hooks/useMyRestaurant'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { updateMyRestaurantTheme, uploadRestaurantBanner, uploadRestaurantLogo } from '@/services/restaurants'
import { showToast } from '@/store/toastStore'
import type { Restaurant } from '@/types/database'
import {
  DEFAULT_RESTAURANT_THEME,
  type RestaurantTheme,
  type ThemeCover,
  type ThemeFontId,
  type ThemeProductLayout,
} from '@/types/theme'
import { errorMessage } from '@/utils/errors'
import { GOOGLE_FONT_IDS, loadThemeFont } from '@/utils/themeFonts'
import { parseRestaurantTheme, resolveMenuTone, themeFontStack } from '@/utils/menuTheme'
import { parseOpeningHours } from '@/utils/openingHours'
import { sanitizeSocialUrlForSave, validateSocialUrl } from '@/utils/socialUrl'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, ImagePlus } from 'lucide-react'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

type Swatch = { value: string; label: string }

const ACCENTS: Swatch[] = [
  { value: '#ff6a1f', label: 'Laranja' },
  { value: '#c8321f', label: 'Vermelho' },
  { value: '#f2b705', label: 'Amarelo' },
  { value: '#2f7d4f', label: 'Verde' },
  { value: '#1f5fbf', label: 'Azul' },
  { value: '#181715', label: 'Preto' },
]
const BACKGROUNDS: Swatch[] = [
  { value: '#f1efec', label: 'Cinza quente' },
  { value: '#ffffff', label: 'Branco' },
  { value: '#fbeee4', label: 'Pêssego claro' },
  { value: '#e8efe6', label: 'Verde claro' },
  { value: '#181715', label: 'Preto' },
]
const SURFACES: Swatch[] = [
  { value: '#ffffff', label: 'Branco' },
  { value: '#f1efec', label: 'Cinza quente' },
  { value: '#fbeee4', label: 'Pêssego claro' },
  { value: '#e8efe6', label: 'Verde claro' },
  { value: '#2f2e2c', label: 'Grafite' },
]
const FONTS: { id: ThemeFontId; label: string }[] = [
  { id: 'rethink', label: 'Rethink' },
  { id: 'dm_sans', label: 'DM Sans' },
  { id: 'poppins', label: 'Poppins' },
  { id: 'playfair', label: 'Playfair' },
  { id: 'lora', label: 'Lora' },
  { id: 'system', label: 'Do aparelho' },
]
const LAYOUTS: { id: ThemeProductLayout; label: string; bars: string[] }[] = [
  { id: 'list', label: 'Lista com foto', bars: ['h-2 w-3/5', 'h-2 w-2/5', 'h-2 w-1/2'] },
  { id: 'cards', label: 'Foto grande', bars: ['h-9 w-full', 'h-2 w-3/5'] },
  { id: 'text', label: 'Só texto', bars: ['h-1.5 w-full', 'h-1.5 w-4/5', 'h-1.5 w-11/12', 'h-1.5 w-3/4'] },
]

const COVERS: { id: Exclude<ThemeCover, 'photo'>; label: string }[] = [
  { id: 'none', label: 'Sem capa' },
  { id: 'color', label: 'Cor' },
  { id: 'gradient', label: 'Degradê' },
  { id: 'check', label: 'Xadrez' },
]

/** Visual desligado em versões antigas: começa do padrão, sem perder logo, capa e redes. */
function startingTheme(restaurant: Restaurant): RestaurantTheme {
  const saved = parseRestaurantTheme(restaurant.theme)
  if (saved.enabled) return saved
  const {
    header_display,
    logo_url,
    header_cover,
    header_banner_url,
    social_instagram_url,
    social_facebook_url,
    show_social_float,
  } = saved
  return {
    ...DEFAULT_RESTAURANT_THEME,
    header_display,
    logo_url,
    header_cover,
    header_banner_url,
    social_instagram_url,
    social_facebook_url,
    show_social_float,
  }
}

export function LookPage() {
  const restaurant = useMyRestaurant()
  const qc = useQueryClient()
  const menu = useMyMenu(restaurant.id)
  // As opções de letra aparecem escritas com a própria fonte.
  useEffect(() => GOOGLE_FONT_IDS.forEach(loadThemeFont), [])

  const canSave = getPlanLimits(restaurant).allowCustomization
  const [saved, setSaved] = useState(() => startingTheme(restaurant))
  const [theme, setTheme] = useState(saved)
  /** As fotos só sobem ao salvar; até lá a prévia usa o arquivo do aparelho. */
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const logoPreview = useObjectUrl(logoFile)
  const coverPreview = useObjectUrl(coverFile)
  const set = (patch: Partial<RestaurantTheme>) => setTheme((t) => ({ ...t, ...patch }))

  const instagramError = validateSocialUrl(theme.social_instagram_url, 'instagram')
  const dirty = logoFile !== null || coverFile !== null || JSON.stringify(theme) !== JSON.stringify(saved)

  const shownTheme: RestaurantTheme = {
    ...theme,
    enabled: true,
    logo_url: logoPreview ?? theme.logo_url,
    header_display: (logoPreview ?? theme.logo_url) ? theme.header_display : 'name',
    header_banner_url: coverPreview ?? theme.header_banner_url,
    social_instagram_url: instagramError ? '' : sanitizeSocialUrlForSave(theme.social_instagram_url),
  }
  const { categories, products, liveMenu } = menu
  const sections = useMemo(() => {
    const own = menuSections(
      categories.filter((c) => c.menu_id === liveMenu?.id),
      products.filter((p) => p.menu_id === liveMenu?.id),
    )
    return own.length > 0 ? own : demoSections(DEMO_DISHES)
  }, [categories, products, liveMenu?.id])
  const hours = useMemo(() => parseOpeningHours(restaurant.opening_hours), [restaurant.opening_hours])

  const mutation = useMutation({
    mutationFn: async () => {
      const [logo, cover] = await Promise.all([
        logoFile ? uploadRestaurantLogo(restaurant.id, logoFile) : theme.logo_url,
        coverFile ? uploadRestaurantBanner(restaurant.id, coverFile) : theme.header_banner_url,
      ])
      return updateMyRestaurantTheme({ ...shownTheme, logo_url: logo, header_banner_url: cover })
    },
    onSuccess: (next) => {
      const parsed = parseRestaurantTheme(next.theme)
      qc.setQueryData(['my-restaurant'], next)
      void qc.invalidateQueries({ queryKey: ['public-restaurant'] })
      setSaved(parsed)
      setTheme(parsed)
      clearFiles()
      showToast('Visual salvo')
    },
    onError: (err) => showToast(limitMessage(errorMessage(err, 'Não deu para salvar. Tente de novo.'))),
  })

  function clearFiles() {
    setLogoFile(null)
    setCoverFile(null)
  }
  function pickCover(file: File) {
    setCoverFile(file)
    set({ header_cover: 'photo' })
  }

  const coverPhoto = shownTheme.header_banner_url
  const tone = resolveMenuTone(shownTheme)
  const coverColors = {
    '--accent': tone.accent,
    '--accent-shade': tone.accentShade,
    '--page': tone.background,
  } as CSSProperties
  const hasLogo = Boolean(shownTheme.logo_url)

  return (
    <>
      <div className="bento items-start">
        <section className="card [--c:7]">
          <h1 className="text-[34px]">Visual</h1>
          {canSave ? null : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-peach p-4">
              <p>
                <strong>Experimente à vontade.</strong> Para salvar, é preciso o Pro.
              </p>
              <Link to="/app/plano" className={buttonClass()}>
                Ver o Pro
              </Link>
            </div>
          )}

          <Group title="Cor de destaque">
            <Colors options={ACCENTS} value={theme.accent_color} onChange={(accent_color) => set({ accent_color })} />
          </Group>
          <Group title="Fundo da página">
            <Colors
              options={BACKGROUNDS}
              value={theme.background_color}
              onChange={(background_color) => set({ background_color, text_color: '' })}
            />
          </Group>
          <Group title="Bloco dos pratos">
            <Colors
              options={SURFACES}
              value={theme.surface_color}
              onChange={(surface_color) => set({ surface_color, text_color: '' })}
            />
            <p className="mt-3 text-muted">A cor do texto se ajusta sozinha para dar para ler.</p>
          </Group>
          <Group title="Letra dos nomes">
            <div className={OPTIONS}>
              {FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="pick"
                  aria-pressed={theme.heading_font_family === f.id}
                  onClick={() => set({ heading_font_family: f.id })}
                >
                  <span className="block text-xl font-bold" style={{ fontFamily: themeFontStack(f.id) }}>
                    Feijoada
                  </span>
                  {f.label}
                </button>
              ))}
            </div>
          </Group>
          <Group title="Formato dos pratos">
            <div className={OPTIONS}>
              {LAYOUTS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className="pick"
                  aria-pressed={theme.product_layout === l.id}
                  onClick={() => set({ product_layout: l.id })}
                >
                  <span className="mb-2.5 grid h-14 content-center gap-1.5" aria-hidden>
                    {l.bars.map((b) => (
                      <i key={b} className={`block rounded-full bg-current opacity-40 ${b}`} />
                    ))}
                  </span>
                  {l.label}
                </button>
              ))}
            </div>
          </Group>
          <Group title="Capa">
            <div className={OPTIONS} style={coverColors}>
              {COVERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="pick"
                  aria-pressed={theme.header_cover === c.id}
                  onClick={() => set({ header_cover: c.id })}
                >
                  <span
                    className={`mb-2 block h-14 rounded-2xl ${c.id === 'none' ? 'border-2 border-dashed border-black/25 bg-(--page)' : `cover-${c.id}`}`}
                  />
                  {c.label}
                </button>
              ))}
              {coverPhoto ? (
                <button
                  type="button"
                  className="pick"
                  aria-pressed={theme.header_cover === 'photo'}
                  onClick={() => set({ header_cover: 'photo' })}
                >
                  <img src={coverPhoto} alt="" className="mb-2 h-14 w-full rounded-2xl object-cover" />
                  Foto
                </button>
              ) : (
                <label className="pick relative cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink">
                  <span className="mb-2 grid h-14 place-items-center rounded-2xl bg-white">
                    <ImagePlus size={22} aria-hidden />
                  </span>
                  Enviar foto
                  <FileInput onPick={pickCover} />
                </label>
              )}
            </div>
            {coverPhoto ? <UploadButton onPick={pickCover}>Trocar foto da capa</UploadButton> : null}
          </Group>
          <Group title="Logo">
            <div className="flex flex-wrap items-center gap-3">
              {hasLogo ? (
                <img
                  src={shownTheme.logo_url!}
                  alt="Logo atual"
                  className="size-16 rounded-2xl bg-paper object-contain p-1"
                />
              ) : (
                <p className="text-muted">Aparece ao lado do nome.</p>
              )}
              <UploadButton
                onPick={(file) => {
                  setLogoFile(file)
                  set({ header_display: 'logo' })
                }}
              >
                {hasLogo ? 'Trocar' : 'Enviar logo'}
              </UploadButton>
              {hasLogo ? (
                <Button
                  variant="quiet"
                  onClick={() => {
                    setLogoFile(null)
                    set({ logo_url: null, header_display: 'name' })
                  }}
                >
                  Remover
                </Button>
              ) : null}
            </div>
          </Group>
          <div className="mt-6">
            <SwitchRow
              title="Selos nos pratos"
              hint="Novo, Mais pedido e Da casa."
              checked={theme.show_product_badges}
              onChange={(show_product_badges) => set({ show_product_badges })}
            />
            <SwitchRow
              title="Instagram"
              hint="Aparece junto do endereço."
              checked={theme.show_social_float}
              onChange={(show_social_float) => set({ show_social_float })}
            />
            {theme.show_social_float ? (
              <Input
                label="Endereço do Instagram"
                inputMode="url"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="instagram.com/seurestaurante"
                value={theme.social_instagram_url}
                error={instagramError}
                onChange={(e) => set({ social_instagram_url: e.target.value })}
              />
            ) : null}
          </div>
        </section>

        <section className="card card-ink flex flex-col items-center gap-[18px] [--c:5] min-[961px]:sticky min-[961px]:top-3">
          <h2>Como o cliente vê</h2>
          <Phone scale={0.86} label="Prévia com o visual escolhido">
            <MenuView
              restaurant={asPublic(restaurant).restaurant}
              hours={hours}
              theme={shownTheme}
              sections={sections}
              preview
            />
          </Phone>
        </section>
      </div>

      {canSave ? (
        <SaveBar
          dirty={dirty}
          saving={mutation.isPending}
          onSave={() => {
            if (instagramError) showToast(instagramError)
            else mutation.mutate()
          }}
          onDiscard={() => {
            setTheme(saved)
            clearFiles()
          }}
        />
      ) : null}
    </>
  )
}

const OPTIONS = 'grid grid-cols-[repeat(auto-fill,minmax(136px,1fr))] gap-2'

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="mb-3">{title}</h2>
      {children}
    </section>
  )
}

type ColorsProps = { options: Swatch[]; value: string; onChange: (value: string) => void }

function Colors({ options, value, onChange }: ColorsProps) {
  const custom = !options.some((o) => o.value === value)
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="grid size-[52px] place-items-center rounded-full border border-black/15 aria-pressed:outline-3 aria-pressed:outline-offset-2 aria-pressed:outline-ink"
          style={{ background: o.value }}
          aria-label={o.label}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        />
      ))}
      <label
        className={`relative flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full bg-paper pl-2 pr-5 font-semibold focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink ${custom ? 'outline-3 outline-offset-2 outline-ink' : ''}`}
      >
        <span
          className="grid size-8 place-items-center rounded-full border border-black/15"
          style={{ background: custom ? value : 'conic-gradient(#e5484d,#f2b705,#2f7d4f,#1f5fbf,#8e4ec6,#e5484d)' }}
        >
          {custom ? <Check size={16} className="text-white mix-blend-difference" aria-hidden /> : null}
        </span>
        Outra cor
        <input
          type="color"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  )
}

function UploadButton({ onPick, children }: { onPick: (file: File) => void; children: ReactNode }) {
  return (
    <label className="btn btn-quiet relative mt-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-ink [.flex>&]:mt-0">
      <ImagePlus size={18} aria-hidden />
      {children}
      <FileInput onPick={onPick} />
    </label>
  )
}

function FileInput({ onPick }: { onPick: (file: File) => void }) {
  return (
    <input
      type="file"
      accept="image/*"
      className="sr-only"
      onChange={(e) => {
        const file = e.target.files?.[0]
        if (file) onPick(file)
        e.target.value = ''
      }}
    />
  )
}
