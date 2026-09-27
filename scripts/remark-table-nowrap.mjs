export default function remarkTableNoWrap() {
  return (tree) => {
    for (let index = tree.children.length - 2; index >= 0; index -= 1) {
      const marker = tree.children[index];
      const table = tree.children[index + 1];

      if (
        marker.type !== "html" ||
        marker.value.trim() !== "<!-- table-nowrap -->" ||
        table.type !== "table"
      ) {
        continue;
      }

      table.data ??= {};
      table.data.hProperties ??= {};
      const existing = table.data.hProperties.className;
      const classNames = Array.isArray(existing)
        ? existing
        : existing
          ? [existing]
          : [];
      table.data.hProperties.className = [
        ...new Set([...classNames, "table-nowrap"]),
      ];
      tree.children.splice(index, 1);
    }
  };
}
