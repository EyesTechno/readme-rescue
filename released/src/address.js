// Corrects the addresses of pictures that still exist, but that nobody sees at the address as it is written.

// GitHub's proxy gives an error for an address with a space after its "?". Before it, a space does no harm.
export const encodeSpaces = (address) => address.replace(/\?.*/s, (query) => query.replaceAll(" ", "%20"));

// The icons that Devicon took out after this version, by the name of their file.
const DEVICON_VERSION = "v2.15.1";
const OLD_DEVICONS = new Set([
  "amazonwebservices-original-wordmark",
  "amazonwebservices-plain-wordmark",
  "appwrite-plain",
  "c-plain",
  "codepen-plain",
  "digitalocean-plain",
  "digitalocean-plain-wordmark",
  "gatling-plain",
  "gatsby-plain",
  "gradle-plain",
  "gradle-plain-wordmark",
  "jasmine-plain",
  "jasmine-plain-wordmark",
  "laravel-plain",
  "laravel-plain-wordmark",
  "lua-original-wordmark",
  "lua-plain-wordmark",
  "mysql-plain",
  "nestjs-plain",
  "nestjs-plain-wordmark",
  "opensuse-plain",
  "opensuse-plain-wordmark",
  "phoenix-plain",
  "processing-original-wordmark",
  "processing-plain-wordmark",
  "rust-plain",
  "spring-plain",
  "spring-plain-wordmark",
  "tailwindcss-plain",
  "typo3-plain",
  "zend-plain",
  "zend-plain-wordmark",
]);
const DEVICON = new RegExp(
  "^(?<start>https://(?:" +
    [
      "raw\\.githubusercontent\\.com/devicons/devicon/",
      "github\\.com/devicons/devicon/(?:raw|blob)/",
      "cdn\\.jsdelivr\\.net/gh/devicons/devicon(?=[@/])",
    ].join("|") +
    "))(?<version>[^/]*)(?<end>/icons/[^/]+/(?<name>[\\w-]+)\\.svg.*)$",
);

function useOldDevicon(address) {
  const { start, end, name } = DEVICON.exec(address)?.groups ?? {};
  if (!OLD_DEVICONS.has(name)) return address;
  const mark = start.endsWith("/") ? "" : "@";
  return start + mark + DEVICON_VERSION + end;
}

// Wikimedia only gives small copies of a picture in these widths: https://w.wiki/GHai
const WIKIMEDIA_WIDTHS = [20, 40, 60, 120, 250, 330, 500, 960, 1280, 1920, 3840];
const WIKIMEDIA = /^(https:\/\/upload\.wikimedia\.org\/[^?#]+\/thumb\/[^?#]+\/[^/?#]*?)(\d+)(px-[^/]+)$/;

// The widest one that is not wider than before, because there is no copy wider than the picture itself.
const useWikimediaWidth = (address) =>
  address.replace(WIKIMEDIA, (all, start, width, end) => {
    const allowed = WIKIMEDIA_WIDTHS.findLast((one) => one <= Number(width)) ?? WIKIMEDIA_WIDTHS[0];
    return start + allowed + end;
  });

// Vector Logo Zone has the logo of Flask in the folder of its new site.
const useNewFlask = (address) =>
  address.replace(
    /^(https:\/\/www\.vectorlogo\.zone\/logos\/)pocoo_flask\/pocoo_flask-(icon|ar21)\.svg/,
    "$1palletsprojects_flask/palletsprojects_flask-$2.svg",
  );

const CORRECTIONS = [encodeSpaces, useOldDevicon, useWikimediaWidth, useNewFlask];

// The address where the same picture is now, or null if nobody knows another one.
export function correctAddress(address) {
  const corrected = CORRECTIONS.reduce((result, correct) => correct(result), address);
  return corrected === address ? null : corrected;
}
