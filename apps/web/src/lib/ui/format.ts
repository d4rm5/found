import type {
	EpistemicGrade,
	EventKind,
	FuzzyDate,
	MediaCategory,
	Place,
	PublicMediaItem,
	PublicPerson,
	PublishedBundle,
	ResearchStatus,
	SourceTier
} from '@found/core/schema';
import {
	computeNodeConfidence,
	type NodeConfidenceStrength,
	type RankedCorridor
} from '$lib/engine';

// --- Epistemic grade ---

export const GRADE_ORDER: EpistemicGrade[] = [
	'verified',
	'documented',
	'strongly_supported',
	'likely',
	'candidate',
	'disputed'
];

export const GRADE_LABEL: Record<EpistemicGrade, string> = {
	verified: 'Primario verificado',
	documented: 'Documentado',
	strongly_supported: 'Muy respaldado',
	likely: 'Probable',
	candidate: 'Hipótesis / Candidato',
	disputed: 'En disputa'
};

export const GRADE_SHORT: Record<EpistemicGrade, string> = {
	verified: 'Verificado',
	documented: 'Documentado',
	strongly_supported: 'Fuerte',
	likely: 'Probable',
	candidate: 'Hipótesis / Candidato',
	disputed: 'En disputa'
};

export const GRADE_NOTE: Record<EpistemicGrade, string> = {
	verified: 'Registro primario leído y verificado',
	documented: 'Citado en un registro identificado',
	strongly_supported: 'Varias fuentes independientes coinciden',
	likely: 'Mejor lectura con evidencia parcial',
	candidate: 'Pista o relato oral, aún sin acta',
	disputed: 'Hay contradicción entre fuentes'
};

/** Nominal bar count per grade, used for legends where no person is involved. */
export const GRADE_BARS: Record<EpistemicGrade, 1 | 2 | 3 | 4 | 5> = {
	verified: 5,
	documented: 4,
	strongly_supported: 3,
	likely: 3,
	candidate: 2,
	disputed: 1
};

export const STATUS_LABEL: Record<ResearchStatus, string> = {
	complete: 'Completo',
	partial: 'Parcial',
	cold: 'Pista fría',
	low_confidence: 'Confianza baja',
	open: 'Abierto',
	living: 'Vivo'
};

export const STATUS_ORDER: ResearchStatus[] = [
	'complete',
	'partial',
	'open',
	'low_confidence',
	'cold',
	'living'
];

// --- Significance tiers ---

export type Tier = 1 | 2 | 3 | 4;

export const TIER_META: Record<
	Tier,
	{ numeral: string; label: string; plural: string; note: string }
> = {
	1: {
		numeral: 'I',
		label: 'Figura histórica destacada',
		plural: 'Figuras históricas destacadas',
		note: 'Personas documentadas en la historia pública o el horizonte más antiguo'
	},
	2: {
		numeral: 'II',
		label: 'Punto de inflexión',
		plural: 'Puntos de inflexión',
		note: 'Migraciones y hallazgos clave que marcaron la historia de la rama'
	},
	3: {
		numeral: 'III',
		label: 'Ancla documental',
		plural: 'Anclas documentales',
		note: 'Ancestros bien documentados que sostienen el árbol'
	},
	4: {
		numeral: 'IV',
		label: 'Frontera abierta',
		plural: 'Fronteras abiertas',
		note: 'Donde hoy se detiene el rastro documental'
	}
};

// --- Events, media, sources ---

export const EVENT_LABEL: Record<EventKind, string> = {
	birth: 'Nacimiento',
	baptism: 'Bautismo',
	census: 'Censo',
	marriage: 'Matrimonio',
	marriage_banns: 'Amonestaciones',
	residence: 'Residencia',
	migration: 'Migración',
	occupation: 'Oficio',
	military: 'Militar',
	will: 'Testamento',
	notarial_deed: 'Escritura',
	death: 'Defunción',
	burial: 'Sepultura',
	other: 'Registro'
};

export const EVENT_KINDS: EventKind[] = [
	'birth',
	'baptism',
	'marriage',
	'marriage_banns',
	'residence',
	'migration',
	'census',
	'occupation',
	'military',
	'will',
	'notarial_deed',
	'death',
	'burial',
	'other'
];

export const MEDIA_LABEL: Record<MediaCategory, string> = {
	portrait: 'Retratos',
	census: 'Censo',
	'vital-record': 'Actas civiles y parroquiales',
	headstone: 'Lápidas',
	obituary: 'Necrológicas',
	military: 'Militar',
	document: 'Documentos'
};

export const MEDIA_ORDER: MediaCategory[] = [
	'portrait',
	'vital-record',
	'census',
	'headstone',
	'obituary',
	'military',
	'document'
];

export const SOURCE_TIER_LABEL: Record<SourceTier, string> = {
	direct: 'Directa',
	secondary: 'Secundaria',
	interpretation: 'Interpretación',
	inference: 'Relato / Inferencia'
};

// --- Names & dates ---

/**
 * Research exports often append working notes to a display name
 * ("… (c.1790–aft.1830) [Strongly Supported]"). Those facts are shown
 * properly elsewhere, so the label keeps only the name.
 */
export function cleanName(raw: string | undefined | null): string {
	if (!raw) return 'Sin nombre';
	let name = raw.trim();
	// Trailing bracketed status notes, but never a leading "[Unknown]".
	name = name.replace(/\s*\[[^\]]*\]\s*$/u, (match, offset: number) => (offset === 0 ? match : ''));
	// Parentheticals that carry years are vitals, not names.
	name = name.replace(/\s*\((?=[^)]*\d{3})[^)]*\)/gu, '');
	name = name.replace(/\s{2,}/g, ' ').trim();
	return name || raw.trim();
}

/** Display name for UI surfaces; keeps the serialized placeholder neutral. */
export function personDisplayName(
	person: Pick<PublicPerson, 'displayName' | 'isRedactedPlaceholder'>
): string {
	return person.isRedactedPlaceholder ? 'Familiar vivo' : cleanName(person.displayName);
}

/** "A. Example" — for tight spaces such as fan-chart slices. */
export function shortName(raw: string | undefined | null, max = 14): string {
	const name = cleanName(raw)
		.replace(/\s*\([^)]*\)/g, '')
		.replace(/"[^"]*"/g, '')
		.replace(/\s{2,}/g, ' ')
		.trim();
	if (name.length <= max) return name;
	const parts = name.split(' ').filter((p) => !/^(rev|capt|lt|gov|dr|mr|mrs|sir|col|gen|hon)\.?,?$/i.test(p));
	if (parts.length >= 2) {
		const last = parts[parts.length - 1]!.replace(/,$/, '');
		const initial = parts[0]!.charAt(0);
		const candidate = `${initial}. ${last}`;
		if (candidate.length <= max) return candidate;
		return last.length <= max ? last : `${last.slice(0, max - 1)}…`;
	}
	return `${name.slice(0, max - 1)}…`;
}

export function yearOf(date: FuzzyDate | undefined): number | undefined {
	if (!date) return undefined;
	return date.sortYear ?? date.earliestYear ?? date.latestYear;
}

const QUALIFIER_PREFIX: Partial<Record<FuzzyDate['qualifier'], string>> = {
	about: 'ca. ',
	before: 'ant. ',
	after: 'post. ',
	calculated: 'ca. ',
	between: 'ca. '
};

export function yearLabel(date: FuzzyDate | undefined): string {
	const y = yearOf(date);
	if (y === undefined) return '';
	return `${QUALIFIER_PREFIX[date!.qualifier] ?? ''}${y}`;
}

export function lifespan(person: PublicPerson): string {
	if (person.isRedactedPlaceholder) return 'Protegido';
	const b = yearLabel(person.birth);
	const d = person.isLiving ? 'Vivo' : yearLabel(person.death);
	if (b && d) return `${b}–${d}`;
	if (b) return `n. ${b}`;
	if (d && d !== 'Vivo') return `f. ${d}`;
	if (person.isLiving) return 'Vivo';
	return 'Sin fechas';
}

export function genLabel(generation: number | undefined): string {
	return generation === undefined ? 'G–' : `G${generation}`;
}

const INT = new Intl.NumberFormat('es-AR');
export function fmtInt(n: number): string {
	return INT.format(n);
}

export function fmtCoord(lat: number, lng: number): string {
	const ns = lat >= 0 ? 'N' : 'S';
	const ew = lng >= 0 ? 'E' : 'W';
	return `${Math.abs(lat).toFixed(3)}° ${ns}  ${Math.abs(lng).toFixed(3)}° ${ew}`;
}

export function fmtBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "Leeds, Yorkshire" from "Leeds, Yorkshire, England, UK". */
export function shortPlace(name: string | undefined, parts = 2): string {
	if (!name) return '';
	return name
		.split(',')
		.map((p) => p.trim())
		.filter(Boolean)
		.slice(0, parts)
		.join(', ');
}

export function precisionLabel(place: Place): string {
	const km = place.uncertaintyRadiusKm;
	const radius = km < 1 ? `${Math.round(km * 1000)} m` : `${fmtInt(Math.round(km))} km`;
	return `${place.precision} · ±${radius}`;
}

export function hostOf(url: string | undefined): string {
	if (!url) return '';
	try {
		return new URL(url).hostname.replace(/^www\./, '');
	} catch {
		return '';
	}
}

/** The path of a URL, trimmed for display; empty when the text is not a URL. */
export function pathOf(url: string | undefined, max = 34): string {
	if (!url) return '';
	try {
		return new URL(url).pathname.slice(0, max);
	} catch {
		return '';
	}
}

export function isUrl(text: string): boolean {
	return /^https?:\/\//i.test(text.trim());
}

/** Turns "1950-census-ada-example-ed12.jpg" into a readable caption. */
export function prettyCaption(caption: string): string {
	const trimmed = caption.trim();
	if (!/\.(jpe?g|png|webp|gif|pdf|tiff?)$/i.test(trimmed) || /\s/.test(trimmed)) return trimmed;
	return trimmed
		.replace(/\.[a-z0-9]+$/i, '')
		.replace(/[-_]+/g, ' ')
		.replace(/\s{2,}/g, ' ')
		.trim();
}

export function isPdf(item: PublicMediaItem): boolean {
	return item.mimeType === 'application/pdf' || /\.pdf($|\?)/i.test(item.src);
}

export function sourceHeading(title: string, citation: string, url?: string): string {
	if (isUrl(title)) {
		const host = hostOf(url ?? title);
		return host || 'Online record';
	}
	if (/^evidence\//i.test(title) || /\.(jpe?g|png|pdf)$/i.test(title)) {
		return prettyCaption(title.split('/').pop() ?? title);
	}
	return title || citation;
}

// --- Confidence (memoised per bundle) ---

const confidenceCache = new WeakMap<object, Map<string, NodeConfidenceStrength>>();

export function confidenceFor(
	person: PublicPerson,
	bundle: PublishedBundle
): NodeConfidenceStrength {
	let byId = confidenceCache.get(bundle);
	if (!byId) {
		byId = new Map();
		confidenceCache.set(bundle, byId);
	}
	let conf = byId.get(person.id);
	if (!conf) {
		conf = computeNodeConfidence(person, bundle);
		byId.set(person.id, conf);
	}
	return conf;
}

const peopleCache = new WeakMap<object, Map<string, PublicPerson>>();

export function peopleById(bundle: PublishedBundle): Map<string, PublicPerson> {
	let map = peopleCache.get(bundle);
	if (!map) {
		map = new Map(bundle.people.map((p) => [p.id, p]));
		peopleCache.set(bundle, map);
	}
	return map;
}

// --- Corridors ---

/**
 * The raw ranking is by head-count, which floats same-town parish hops to the
 * top. For storytelling we want the journeys: ocean crossings first, then by
 * how far and how many people travelled.
 */
export function rankJourneys(corridors: RankedCorridor[], minKm = 80): RankedCorridor[] {
	return corridors
		.filter((c) => c.distanceKm >= minKm)
		.slice()
		.sort(
			(a, b) =>
				Number(b.isTransatlantic) - Number(a.isTransatlantic) ||
				b.count - a.count ||
				b.distanceKm - a.distanceKm
		);
}

// --- Easing for JS-driven motion ---

/** cubic-bezier(0.2, 0, 0, 1) evaluated numerically. */
export function easeStandard(t: number): number {
	if (t <= 0) return 0;
	if (t >= 1) return 1;
	const x1 = 0.2;
	const y1 = 0;
	const x2 = 0;
	const y2 = 1;
	const bez = (u: number, a: number, b: number) =>
		3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;
	let lo = 0;
	let hi = 1;
	let u = t;
	for (let i = 0; i < 18; i++) {
		u = (lo + hi) / 2;
		if (bez(u, x1, x2) < t) lo = u;
		else hi = u;
	}
	return bez(u, y1, y2);
}

export function prefersReducedMotion(): boolean {
	return (
		typeof window !== 'undefined' &&
		window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
	);
}
