export const createEmptyHighlight = () => ({
  text: "",
  icon: "CheckCircle2",
});

export const createEmptySpecificationGroup = (groupName = "") => ({
  groupName,
  items: [{ name: "", value: "" }],
});

export const moveArrayItem = (list, fromIndex, toIndex) => {
  if (
    !Array.isArray(list) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
};

export const hydrateSpecificationGroups = (product) => {
  if (
    Array.isArray(product?.specificationGroups) &&
    product.specificationGroups.length > 0
  ) {
    return product.specificationGroups.map((group) => ({
      groupName: group.groupName || "",
      items:
        Array.isArray(group.items) && group.items.length > 0
          ? group.items.map((item) => ({
              name: item.name || "",
              value: item.value || "",
            }))
          : [{ name: "", value: "" }],
    }));
  }

  const rawSpecs = product?.specifications;
  const entries =
    rawSpecs && typeof rawSpecs === "object"
      ? Object.entries(rawSpecs).filter(
          ([k, v]) => String(k || "").trim() && String(v || "").trim(),
        )
      : [];

  if (entries.length > 0) {
    return [
      {
        groupName: "General",
        items: entries.map(([name, value]) => ({
          name: String(name),
          value: String(value),
        })),
      },
    ];
  }

  return [createEmptySpecificationGroup("General")];
};

export const hydrateHighlights = (product) => {
  if (Array.isArray(product?.highlights) && product.highlights.length > 0) {
    return product.highlights.map((item) => ({
      text: item?.text || "",
      icon: item?.icon || "CheckCircle2",
    }));
  }
  return [];
};

export const serializeHighlights = (highlights = []) =>
  highlights
    .map((item) => ({
      text: String(item?.text || "").trim(),
      icon: String(item?.icon || "CheckCircle2").trim() || "CheckCircle2",
    }))
    .filter((item) => item.text.length > 0);

export const serializeSpecificationGroups = (groups = []) =>
  groups
    .map((group) => ({
      groupName: String(group?.groupName || "").trim(),
      items: (Array.isArray(group?.items) ? group.items : [])
        .map((item) => ({
          name: String(item?.name || "").trim(),
          value: String(item?.value || "").trim(),
        }))
        .filter((item) => item.name.length > 0 && item.value.length > 0),
    }))
    .filter((group) => group.groupName.length > 0 && group.items.length > 0);

export const flattenSpecificationGroups = (groups = []) => {
  const result = {};
  for (const group of groups) {
    for (const item of group.items || []) {
      if (item.name && item.value && !result[item.name]) {
        result[item.name] = item.value;
      }
    }
  }
  return result;
};

/**
 * Normalizes AI-generated specification groups into the exact `{ groupName, items: [{ name, value }] }`
 * structure expected by ProductSpecifications and the Mongoose Product schema, removing empty rows
 * and deduplicating group/attribute names.
 */
export const normalizeAISpecificationGroups = (rawGroups = []) => {
  if (!Array.isArray(rawGroups)) return [];

  const groupMap = new Map();

  for (const rawGroup of rawGroups) {
    const groupName = String(rawGroup?.groupName || "").trim() || "General";
    const groupKey = groupName.toLowerCase();
    const rawItems = Array.isArray(rawGroup?.items) ? rawGroup.items : [];

    const existingGroup = groupMap.get(groupKey) || {
      groupName,
      items: [],
      seenAttrKeys: new Set(),
    };

    for (const rawItem of rawItems) {
      const name = String(rawItem?.name ?? rawItem?.key ?? "").trim();
      const value = String(rawItem?.value ?? "").trim();
      if (!name || !value) continue;

      const attrKey = name.toLowerCase();
      if (existingGroup.seenAttrKeys.has(attrKey)) continue;

      existingGroup.seenAttrKeys.add(attrKey);
      existingGroup.items.push({ name, value });
    }

    if (existingGroup.items.length > 0) {
      groupMap.set(groupKey, existingGroup);
    }
  }

  return Array.from(groupMap.values()).map(({ groupName, items }) => ({
    groupName,
    items,
  }));
};
