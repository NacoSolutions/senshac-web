import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const componentPath = new URL(
	"../src/components/sections/projects/Details.astro",
	import.meta.url,
);

const calmaDetails = {
	services: "HABITACIÓN FAMILIAR DE HOTEL / 50 m²",
	category: "Propuesta presentada con noordstudio_",
	area: "",
	location: "",
	servicesLabel: "",
	categoryLabel: "",
	areaLabel: "",
	locationLabel: "",
};

function renderDetailValues(details) {
	return [details.services, details.category, details.area, details.location].filter(
		(value) => value.trim(),
	);
}

test("Calma renders canonical unlabelled values without the legacy grid", async () => {
	const component = await readFile(componentPath, "utf8");
	const labels = [
		calmaDetails.servicesLabel,
		calmaDetails.categoryLabel,
		calmaDetails.areaLabel,
		calmaDetails.locationLabel,
	];
	const values = renderDetailValues(calmaDetails);

	assert.ok(labels.every((label) => label === ""));
	assert.deepEqual(values, [
		"HABITACIÓN FAMILIAR DE HOTEL / 50 m²",
		"Propuesta presentada con noordstudio_",
	]);
	assert.match(component, /const values = \[services, category, area, location\]/);
	assert.match(component, /const hasLabels = labels\.some\(\(label\) => label\.trim\(\)\)/);
	assert.match(component, /values\.map\(\(value\) =>/);
	assert.match(component, /hasLabels \? \(/);
	assert.match(component, /\) : values\.length > 0 \?/);
	assert.match(component, /grid grid-cols-2 md:grid-cols-4/);
});
