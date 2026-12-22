
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "POST method required"
    });
  }

  const apiKey = process.env.MAGIC_HOUR_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "Magic Hour API key is missing"
    });
  }

  try {
    const { action = "create", prompt, projectId } = req.body || {};

    // CHECK VIDEO STATUS
    if (action === "status") {
      if (
        typeof projectId !== "string" ||
        projectId.length > 150
      ) {
        return res.status(400).json({
          error: "Invalid project ID"
        });
      }

      const response = await fetch(
        "https://api.magichour.ai/v1/video-projects/" +
        encodeURIComponent(projectId),
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            Accept: "application/json"
          }
        }
      );

      const data = await response.json();

      return res.status(response.status).json(data);
    }

    // CREATE VIDEO
    if (
      typeof prompt !== "string" ||
      prompt.trim().length < 3 ||
      prompt.length > 2000
    ) {
      return res.status(400).json({
        error: "Please enter a valid video prompt."
      });
    }

    const response = await fetch(
      "https://api.magichour.ai/v1/text-to-video",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "Idempotency-Key": crypto.randomUUID()
        },
        body: JSON.stringify({
          name: "AI Movie Generator",
          model: "ltx-2.5",
          resolution: "480p",
          aspect_ratio: "16:9",
          end_seconds: 5,
          audio: false,
          style: {
            prompt: prompt.trim()
          }
        })
      }
    );

    const data = await response.json();

    return res.status(response.status).json(data);

  } catch (error) {
    console.error("Generation error:", error);

    return res.status(500).json({
      error: "Video generation request failed."
    });
  }
};
