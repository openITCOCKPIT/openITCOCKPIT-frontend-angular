import { SelectItemOptionGroup } from '../../layouts/primeng/select.interface';

/**
 * ITC-3897
 * Options of the event type filter: one group per category (in the order of the backend), types sorted by label.
 * Used by the event log index and the event log of a host.
 *
 * @param typeCategories type => category
 * @param categoryTranslations category => label, in display order
 * @param typeTranslations type => label
 */
export function buildEventlogTypeOptions(
    typeCategories: Record<string, string>,
    categoryTranslations: Record<string, string>,
    typeTranslations: Record<string, string>
): SelectItemOptionGroup[] {
    const groups: Record<string, SelectItemOptionGroup> = {};
    for (const category of Object.keys(categoryTranslations)) {
        groups[category] = {label: categoryTranslations[category], value: category, items: []};
    }
    for (const [type, category] of Object.entries(typeCategories)) {
        if (!groups[category]) {
            groups[category] = {label: category, value: category, items: []};
        }
        groups[category].items.push({
            value: type,
            label: typeTranslations[type] ?? type
        });
    }

    return Object.values(groups)
        .filter(group => group.items.length > 0)
        .map(group => {
            group.items.sort((a, b) => String(a.label).localeCompare(String(b.label)));
            return group;
        });
}
