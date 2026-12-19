import supabase from "../config/supabase.js";

describe("Supabase Storage upload", () => {
  it("should upload and delete a test file", async () => {
    const bucket = "kyc-documents";
    const path = `test-uploads/test-${Date.now()}.txt`;

    const file = Buffer.from("Supabase upload test");

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        contentType: "text/plain",
        upsert: false,
      });

    expect(error).toBeNull();
    expect(data.path).toBe(path);

    const { error: deleteError } = await supabase.storage
      .from(bucket)
      .remove([path]);

    expect(deleteError).toBeNull();
  });
});