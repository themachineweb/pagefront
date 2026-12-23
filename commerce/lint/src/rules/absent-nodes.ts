/**
 * The properties each sheet spec defines for the nodes that admit
 * `pagefront:absent`, for the "property the spec does not define for that
 * node" warnings (PDP-W-049, ORG-W-012, COL-W-008). Each set is the
 * `properties` of the node's definition in the editable schema head
 * (commerce/spec/product.json, organization.json, collection.json), sorted;
 * declared-absence.test.mjs fails when a set drifts from its head. The
 * `location` entry of an organization sheet is a Schema.org `Place` the
 * schema does not constrain, so its set is the one "Store locations" in
 * organization.md names.
 */
export const PRODUCT_DATA_BLOCK = new Set<string>(["@context", "@id", "@type", "additionalProperty", "aggregateRating", "brand", "category", "color", "countryOfOrigin", "depth", "description", "gtin", "gtin13", "hasCertification", "hasPart", "hasVariant", "height", "image", "inLanguage", "isPartOf", "isRelatedTo", "isSimilarTo", "isVariantOf", "manufacturer", "material", "mpn", "name", "offers", "pagefront:absent", "pagefront:adultContent", "pagefront:availableLanguages", "pagefront:careInstructions", "pagefront:configurator", "pagefront:construction", "pagefront:document", "pagefront:fabricComposition", "pagefront:featureGroup", "pagefront:gemstone", "pagefront:legalEntity", "pagefront:madeToOrderTerms", "pagefront:manufacturerWarranty", "pagefront:manufacturingChain", "pagefront:materialComposition", "pagefront:packQuantity", "pagefront:productHighlights", "pagefront:relatedProduct", "pagefront:safetyNotice", "pagefront:safetyWarning", "pagefront:sizeChart", "pagefront:sizeRecommendation", "pagefront:suitability", "productGroupID", "productID", "question", "review", "sku", "subjectOf", "url", "variesBy", "video", "weight", "width"]);

export const PRODUCT_VARIANT_ENTRY = new Set<string>(["@id", "@type", "additionalProperty", "color", "gtin", "gtin13", "image", "material", "mpn", "name", "pagefront:absent", "pagefront:packQuantity", "pagefront:suitability", "price", "productID", "sheet_url", "size", "sku", "url"]);

export const PRODUCT_OFFER = new Set<string>(["@id", "@type", "acceptedPaymentMethod", "areaServed", "availability", "eligibleRegion", "hasMerchantReturnPolicy", "itemCondition", "itemOffered", "pagefront:absent", "pagefront:configuratorPricing", "pagefront:estimatedDelivery", "pagefront:promotions", "price", "priceCurrency", "priceSpecification", "seller", "shippingDetails", "warranty"]);

export const PRODUCT_AGGREGATE_OFFER = new Set<string>(["@id", "@type", "areaServed", "availability", "eligibleRegion", "highPrice", "itemCondition", "lowPrice", "offerCount", "pagefront:absent", "pagefront:configuratorPricing", "priceCurrency", "seller", "validFrom", "validThrough"]);

export const ORGANIZATION_DATA_BLOCK = new Set<string>(["@context", "@id", "@type", "address", "aggregateRating", "brand", "contactPoint", "description", "email", "foundingDate", "hasCertification", "hasMerchantReturnPolicy", "hasOfferCatalog", "identifier", "inLanguage", "iso6523Code", "legalName", "location", "logo", "name", "numberOfEmployees", "pagefront:absent", "pagefront:authorizedResellers", "pagefront:availableLanguages", "pagefront:catalogFeed", "pagefront:checkoutHosts", "pagefront:commerceRole", "pagefront:fulfillmentTerms", "pagefront:liveState", "pagefront:socialAccount", "parentOrganization", "paymentAccepted", "question", "sameAs", "slogan", "subOrganization", "subjectOf", "url"]);

export const COLLECTION_DATA_BLOCK = new Set<string>(["@context", "@id", "@type", "brand", "description", "hasPart", "image", "inLanguage", "isPartOf", "name", "pagefront:absent", "pagefront:availableLanguages", "pagefront:collectionKind", "url"]);

export const COLLECTION_MEMBER_ENTRY = new Set<string>(["@id", "@type", "name", "pagefront:absent", "pagefront:collectionKind", "pagefront:sheetUrl", "url"]);

/** A `location` entry: the Place properties "Store locations" in organization.md names. */
export const ORGANIZATION_LOCATION = new Set<string>(["@type", "@id", "name", "address", "openingHoursSpecification", "telephone", "email", "url", "geo", "image", "pagefront:absent"]);
