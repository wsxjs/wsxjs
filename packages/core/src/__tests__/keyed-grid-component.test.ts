import { LightComponent } from "../light-component";
import { h } from "../jsx-factory";

const dayKeys = (year: number, month: number) => {
    const lead = new Date(year, month, 1).getDay();
    const length = Math.ceil((lead + new Date(year, month + 1, 0).getDate()) / 7) * 7;
    return Array.from({ length }, (_, i) => new Date(year, month, 1 - lead + i).toDateString());
};

class MonthGrid extends LightComponent {
    private year = 2026;
    private month = 11;

    show(year: number, month: number) {
        this.year = year;
        this.month = month;
        this.scheduleRerender();
    }

    render() {
        return h(
            "div",
            { class: "grid" },
            ...dayKeys(this.year, this.month).map((day) => h("span", { key: day }, day))
        );
    }
}
customElements.define("test-month-grid", MonthGrid);

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

test("a component re-rendering a keyed month grid shows every day in order", async () => {
    const grid = document.createElement("test-month-grid") as MonthGrid;
    document.body.appendChild(grid);
    const shown = () => Array.from(grid.querySelectorAll("span"), (cell) => cell.textContent);
    await settle();

    // Neighbouring months share a week, so keyed cells move within the grid.
    for (const [year, month] of [
        [2027, 0],
        [2027, 1],
        [2027, 0],
        [2026, 11],
    ]) {
        grid.show(year, month);
        await settle();
        expect(shown()).toEqual(dayKeys(year, month));
    }

    grid.remove();
});
