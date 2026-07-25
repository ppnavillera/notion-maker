export interface NotionProperty {
  id: string;
  name: string;
  type: string;
}

export type NotionSchema = Record<string, NotionProperty>;

export async function getDatabaseSchema(
  databaseId: string,
  apiKey: string
): Promise<NotionSchema> {
  // 1. Clean ID
  let dbId = databaseId.replace(/-/g, "");
  const match = dbId.match(/([a-f0-9]{32})/);
  if (match) dbId = match[1];

  // 2. Step 1: Fetch Database to get Data Source ID
  console.log(`[Notion Service] Step 1: Fetching Database Info for ${dbId}`);
  const dbResponse = await fetch("/api/notion", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey,
      endpoint: `databases/${dbId}`, // Method is GET by default
    }),
  });

  const dbData = await dbResponse.json();
  console.log("[Notion Service] Step 1 Response:", dbData);

  if (!dbResponse.ok) {
    throw new Error(
      dbData.error || `Failed to fetch database (${dbData.code})`
    );
  }

  // 3. Extract Data Source ID
  // API v2025-09-03: databases returns { data_sources: [{ id, ... }] }
  const dataSources = dbData.data_sources;
  if (!dataSources || dataSources.length === 0) {
    // Fallback check: maybe it's the old format or direct?
    // If properties exist here, return them (backward compatibility or user mistake about version)
    if (dbData.properties) {
      console.warn(
        "[Notion Service] 'properties' found directly. Using legacy format."
      );
      return parseProperties(dbData.properties);
    }
    throw new Error(`No data sources found in database ${dbId}.`);
  }

  const dataSourceId = dataSources[0].id;
  console.log(`[Notion Service] Step 2: Fetching Data Source ${dataSourceId}`);

  // 4. Step 2: Fetch Data Source to get Properties
  const dsResponse = await fetch("/api/notion", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey,
      endpoint: `data_sources/${dataSourceId}`, // verified endpoint
    }),
  });

  const dsData = await dsResponse.json();
  console.log("[Notion Service] Step 2 Response:", dsData);

  if (!dsResponse.ok) {
    throw new Error(
      dsData.error || `Failed to fetch data source (${dsData.code})`
    );
  }

  if (!dsData.properties) {
    throw new Error("No properties found in data source.");
  }

  return parseProperties(dsData.properties);
}

function parseProperties(properties: any): NotionSchema {
  const schema: NotionSchema = {};
  for (const [key, value] of Object.entries(properties)) {
    const prop = value as any;
    schema[key] = {
      id: prop.id,
      name: prop.name,
      type: prop.type,
    };
  }
  return schema;
}

export async function createNotionPage(
  databaseId: string,
  apiKey: string,
  properties: any
) {
  const response = await fetch("/api/notion", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      apiKey,
      endpoint: "pages",
      method: "POST",
      body: {
        parent: { database_id: databaseId },
        properties: properties,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Failed to create page");
  }
  return data;
}

export async function bulkUploadToNotion(
  items: any[],
  mapping: Record<string, string>, // jsonKey -> notionPropertyName
  schema: NotionSchema,
  databaseId: string,
  apiKey: string,
  onProgress: (
    current: number,
    total: number,
    status: "success" | "error",
    error?: any,
    index?: number,
    item?: any
  ) => void
) {
  let successCount = 0;
  const total = items.length;

  for (let i = 0; i < total; i++) {
    const item = items[i];

    // Transform item to notion properties based on mapping and schema
    const notionProperties: any = {};

    for (const [jsonKey, notionPropName] of Object.entries(mapping)) {
      if (!notionPropName || notionPropName === "__skip__") continue;

      const propDef = schema[notionPropName];
      if (!propDef) continue;

      const value = item[jsonKey];
      if (value === undefined || value === null) continue;

      // Simple type conversion
      switch (propDef.type) {
        case "title":
        case "rich_text":
          notionProperties[notionPropName] = {
            [propDef.type]: [{ text: { content: String(value) } }],
          };
          break;
        case "number":
          let numVal = Number(value);
          if (isNaN(numVal) && typeof value === "string" && value.includes("⭐")) {
            numVal = (value.match(/⭐/g) || []).length;
          }
          notionProperties[notionPropName] = {
            number: isNaN(numVal) ? 0 : numVal,
          };
          break;
        case "select":
          notionProperties[notionPropName] = {
            select: { name: String(value) },
          };
          break;
        case "multi_select":
          // Assume value is array or comma separated string
          const options = Array.isArray(value)
            ? value
            : String(value)
                .split(",")
                .map((s) => s.trim());
          notionProperties[notionPropName] = {
            multi_select: options.map((o: string) => ({ name: o })),
          };
          break;
        case "date":
          // Assume ISO string
          notionProperties[notionPropName] = {
            date: { start: new Date(String(value)).toISOString() },
          };
          break;
        case "checkbox":
          notionProperties[notionPropName] = {
            checkbox: Boolean(value),
          };
          break;
        case "url":
          notionProperties[notionPropName] = {
            url: String(value),
          };
          break;
        case "email":
          notionProperties[notionPropName] = {
            email: String(value),
          };
          break;
        default:
          // Fallback to rich_text if possible or ignore
          console.warn(`Unsupported type ${propDef.type} for key ${jsonKey}`);
      }
    }

    try {
      await createNotionPage(databaseId, apiKey, notionProperties);
      onProgress(i + 1, total, "success", undefined, i, item);
      successCount++;
    } catch (e: any) {
      console.error(`Error uploading item ${i}:`, e);
      onProgress(i + 1, total, "error", e, i, item);
    }

    // Rate limit delay: 400ms
    if (i < total - 1) {
      await new Promise((resolve) => setTimeout(resolve, 450));
    }
  }

  return successCount;
}
