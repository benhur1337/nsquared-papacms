import "dotenv/config";
import { eq } from "drizzle-orm";
import { pageTranslationMaps, titleTranslationMaps, normalizeTranslationSource, type TranslationLocale } from "./page-translations";
import { db } from "@/src/index";
import { pagesTable } from "@/src/db/schema";
import { getLocaleDir } from "@/i18n/routing";
import { normalizePageDocument, type PageDocument, type PageNode } from "@/src/page-document";

const targetLocales: TranslationLocale[] = ["es", "fr", "de", "th", "ar"];
const overwrite = process.argv.includes("--overwrite");
const dryRun = process.argv.includes("--dry-run");

async function main() {
  const englishPages = await db
    .select()
    .from(pagesTable)
    .where(eq(pagesTable.locale, "en"));

  if (dryRun) {
    auditTranslations(englishPages);
    return;
  }

  for (const locale of targetLocales) {
    let seeded = 0;

    for (const page of englishPages) {
      const content = translateDocument(page.content, locale);
      const title = translateTitle(page.title, locale);
      const values = {
        title,
        slug: page.slug,
        locale,
        content,
        isDynamic: page.isDynamic,
      };

      if (overwrite) {
        await db
          .insert(pagesTable)
          .values(values)
          .onConflictDoUpdate({
            target: [pagesTable.slug, pagesTable.locale],
            set: {
              title,
              content,
              isDynamic: page.isDynamic,
              updatedAt: new Date(),
            },
          });
      } else {
        await db
          .insert(pagesTable)
          .values(values)
          .onConflictDoNothing({
            target: [pagesTable.slug, pagesTable.locale],
          });
      }

      seeded += 1;
    }

    console.log(`${locale}: processed ${seeded} translated page documents`);
  }

  console.log(
    overwrite
      ? "Translations seeded; existing locale rows were overwritten."
      : "Translations seeded; existing locale rows were preserved.",
  );
}

function auditTranslations(
  englishPages: Array<{ title: string; slug: string; content: PageDocument }>,
) {
  const missingTitles = new Set<string>();
  const missingCopy = new Map<string, Set<string>>();

  for (const page of englishPages) {
    const normalizedTitle = normalizeTranslationSource(page.title);
    if (
      targetLocales.some(
        (locale) => !titleTranslationMaps[locale].has(normalizedTitle),
      )
    ) {
      missingTitles.add(`${page.slug}: ${page.title}`);
    }

    const visit = (node: PageNode) => {
      const props = node.props as unknown as Record<string, unknown>;
      if (typeof props.text === "string") {
        const normalized = normalizeTranslationSource(props.text);
        if (
          normalized &&
          targetLocales.some(
            (locale) => !pageTranslationMaps[locale].has(normalized),
          )
        ) {
          const slugs = missingCopy.get(normalized) ?? new Set<string>();
          slugs.add(page.slug);
          missingCopy.set(normalized, slugs);
        }
      }

      if ("children" in node) {
        node.children.forEach(visit);
      }
    };

    visit(page.content.root);
  }

  console.log(
    `Audited ${englishPages.length} English page documents against ${targetLocales.length} target locales.`,
  );
  console.log(`Missing page titles: ${missingTitles.size}`);
  for (const title of [...missingTitles].sort()) {
    console.log(`  ${title}`);
  }
  console.log(`Missing visitor-visible text values: ${missingCopy.size}`);
  for (const [copy, slugs] of [...missingCopy.entries()].sort()) {
    console.log(`  [${[...slugs].sort().join(", ")}] ${copy}`);
  }
}

function translateTitle(title: string, locale: TranslationLocale): string {
  return titleTranslationMaps[locale].get(normalizeTranslationSource(title)) ?? title;
}

function translateDocument(
  source: PageDocument,
  locale: TranslationLocale,
): PageDocument {
  const document = structuredClone(source);
  const isRtl = getLocaleDir(locale) === "rtl";

  const visit = (node: PageNode) => {
    node.id = `${node.id}-${locale}`;

    const props = node.props as unknown as Record<string, unknown>;

    // Alignment is authored per node against a left-to-right reading order,
    // so mirror it for RTL locales rather than leaving Arabic flush left.
    if (isRtl && props.textAlign === "left") {
      props.textAlign = "right";
    } else if (isRtl && props.textAlign === "right") {
      props.textAlign = "left";
    }

    if (typeof props.text === "string") {
      props.text = translateValue(props.text, locale);
    }

    if (typeof props.alt === "string") {
      props.alt = translateValue(props.alt, locale);
    }

    if (Array.isArray(props.images)) {
      for (const image of props.images as Array<{ id: string; alt: string }>) {
        image.id = `${image.id}-${locale}`;
        image.alt = translateValue(image.alt, locale);
      }
    }

    if ("children" in node) {
      for (const child of node.children) {
        visit(child);
      }
    }
  };

  visit(document.root);
  return normalizePageDocument(document);
}

function translateValue(value: string, locale: TranslationLocale): string {
  const normalized = normalizeTranslationSource(value);
  return pageTranslationMaps[locale].get(normalized) ?? value;
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
