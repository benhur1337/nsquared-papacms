import type { PageDocument, PageNode } from "@/src/page-document";

// Navbar/footer documents live in the `pages` table under these reserved
// slugs. They are excluded from the dashboard page list and never routed
// publicly — layout.tsx renders them around every public page instead.
export const NAVBAR_SLUG = "/__navbar";
export const FOOTER_SLUG = "/__footer";

export function isChromeSlug(slug: string): boolean {
  return slug === NAVBAR_SLUG || slug === FOOTER_SLUG;
}

export type NavLink = { label: string; href: string };

// The site header keeps its own theme-aware styling and only takes the nav
// items (label + href) from the navbar document: every `button` block in the
// document, in document order, becomes one nav link.
export function extractNavLinks(document: PageDocument): NavLink[] {
  const links: NavLink[] = [];

  const visit = (node: PageNode) => {
    if (node.type === "button") {
      links.push({ label: node.props.text, href: node.props.href });
      return;
    }

    if ("children" in node) {
      for (const child of node.children) {
        visit(child);
      }
    }
  };

  visit(document.root);

  return links;
}

export const defaultNavbarDocument: PageDocument = {
  version: 1,
  root: {
    id: "navbar-root",
    type: "section",
    props: {
      name: "Navbar",
      width: "100%",
      height: "auto",
      borderWidth: "0rem",
      borderColor: "#000000",
      borderRadius: "0rem",
      padding: "1rem",
      margin: "0rem",
      gap: "0rem",
    },
    children: [
      {
        id: "navbar-row",
        type: "row",
        props: {
          name: "Navbar row",
          alignItems: "center",
          justifyContent: "between",
          borderWidth: "0rem",
          borderColor: "#000000",
          borderRadius: "0rem",
          padding: "0rem",
          margin: "0rem",
          gap: "1rem",
        },
        children: [
          {
            id: "navbar-brand",
            type: "heading",
            props: {
              text: "PapaCMS",
              fontSize: "1.25rem",
              fontWeight: "700",
              textAlign: "left",
              color: "#111111",
              borderWidth: "0rem",
              borderColor: "#000000",
              borderRadius: "0rem",
            },
          },
          {
            id: "navbar-links",
            type: "row",
            props: {
              name: "Links",
              alignItems: "center",
              justifyContent: "end",
              borderWidth: "0rem",
              borderColor: "#000000",
              borderRadius: "0rem",
              padding: "0rem",
              margin: "0rem",
              gap: "0.5rem",
            },
            children: [
              {
                id: "navbar-link-home",
                type: "button",
                props: {
                  text: "Home",
                  href: "/",
                  fontSize: "0.875rem",
                  fontWeight: "500",
                  textAlign: "center",
                  color: "#111111",
                  backgroundColor: "#ffffff",
                  hoverColor: "#111111",
                  hoverBackgroundColor: "#f4f4f5",
                  borderWidth: "0rem",
                  borderColor: "#000000",
                  borderRadius: "0.5rem",
                },
              },
              {
                id: "navbar-link-about",
                type: "button",
                props: {
                  text: "About",
                  href: "/about",
                  fontSize: "0.875rem",
                  fontWeight: "500",
                  textAlign: "center",
                  color: "#111111",
                  backgroundColor: "#ffffff",
                  hoverColor: "#111111",
                  hoverBackgroundColor: "#f4f4f5",
                  borderWidth: "0rem",
                  borderColor: "#000000",
                  borderRadius: "0.5rem",
                },
              },
            ],
          },
        ],
      },
    ],
  },
};

export const defaultFooterDocument: PageDocument = {
  version: 1,
  root: {
    id: "footer-root",
    type: "section",
    props: {
      name: "Footer",
      width: "100%",
      height: "auto",
      borderWidth: "0rem",
      borderColor: "#000000",
      borderRadius: "0rem",
      padding: "2rem",
      margin: "0rem",
      gap: "0.5rem",
    },
    children: [
      {
        id: "footer-text",
        type: "paragraph",
        props: {
          text: "© PapaCMS. All rights reserved.",
          fontSize: "0.875rem",
          fontWeight: "400",
          textAlign: "center",
          color: "#71717a",
          borderWidth: "0rem",
          borderColor: "#000000",
          borderRadius: "0rem",
        },
      },
    ],
  },
};
