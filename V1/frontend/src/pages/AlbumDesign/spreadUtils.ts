export type SpreadGroup = {
  indices: number[];
};

const clampIndex = (index: number, total: number) => {
  if (total <= 0) {
    return 0;
  }
  if (Number.isNaN(index)) {
    return 0;
  }
  if (index < 0) {
    return 0;
  }
  if (index >= total) {
    return total - 1;
  }
  return index;
};

export const getSpreadGroups = (total: number): SpreadGroup[] => {
  if (total <= 0) {
    return [];
  }
  if (total === 1) {
    return [{ indices: [0] }];
  }

  const groups: SpreadGroup[] = [];
  const coverGroup = [0];
  if (total > 1) {
    coverGroup.push(1);
  }
  groups.push({ indices: coverGroup });

  if (total === 2) {
    return groups;
  }

  groups.push({ indices: [2] });

  let cursor = 3;
  while (cursor < total) {
    if (cursor + 1 < total) {
      groups.push({ indices: [cursor, cursor + 1] });
      cursor += 2;
    } else {
      groups.push({ indices: [cursor] });
      cursor += 1;
    }
  }

  return groups;
};

export const getDisplaySpreadIndices = (index: number, total: number) => {
  if (total <= 0) {
    return { primaryIndex: null as number | null, secondaryIndex: null as number | null };
  }
  const safeIndex = clampIndex(index, total);
  const groups = getSpreadGroups(total);
  const targetGroup = groups.find((group) => group.indices.includes(safeIndex));
  if (!targetGroup) {
    return {
      primaryIndex: safeIndex,
      secondaryIndex: null,
    };
  }
  const [primaryIndex = null, secondaryIndex = null] = targetGroup.indices;
  return { primaryIndex, secondaryIndex };
};
