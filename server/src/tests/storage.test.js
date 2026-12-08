
import supabase from "../config/supabase.js";

describe("Local Supabase Storage", () => {
  const bucket = "kyc-documents";
  const filePath = `test/${Date.now()}-kyc-test.txt`;

  afterAll(async () => {
    await supabase.storage.from(bucket).remove([filePath]);
  });

  it("uploads and retrieves a document", async () => {
    const content = Buffer.from("KYC storage integration test");

    const { data: uploaded, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, content, {
        contentType: "text/plain",
        upsert: false,
      });

    expect(uploadError).toBeNull();
    expect(uploaded.path).toBe(filePath);

    const { data: files, error: listError } = await supabase.storage
      .from(bucket)
      .list("test");

    expect(listError).toBeNull();
    expect(files.some((file) => file.name === filePath.split("/").pop())).toBe(true);
  });
});
