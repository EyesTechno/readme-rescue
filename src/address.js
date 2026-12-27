// Corrects the addresses that GitHub cannot show as they are written.

// GitHub's proxy gives an error for an address with a space after its "?". Before it, a space does no harm.
export const encodeSpaces = (address) => address.replace(/\?.*/s, (query) => query.replaceAll(" ", "%20"));
