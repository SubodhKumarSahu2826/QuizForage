import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return new Response(JSON.stringify({ error: "No file uploaded" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log("Processing PDF:", file.name, "Size:", file.size);

    // Read file as array buffer
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Extract text from PDF using a simple text extraction approach
    // Convert to string and extract readable text
    const decoder = new TextDecoder('utf-8', { fatal: false });
    let rawText = decoder.decode(uint8Array);

    // PDF text extraction - look for text streams
    const extractedTexts: string[] = [];

    // Method 1: Extract text between BT and ET markers (PDF text objects)
    const textObjectRegex = /BT\s*([\s\S]*?)\s*ET/g;
    let match;
    while ((match = textObjectRegex.exec(rawText)) !== null) {
      const textBlock = match[1];
      // Extract text from Tj and TJ operators
      const tjMatches = textBlock.match(/\((.*?)\)\s*Tj/g);
      if (tjMatches) {
        tjMatches.forEach(tj => {
          const text = tj.match(/\((.*?)\)/)?.[1];
          if (text) extractedTexts.push(text);
        });
      }
    }

    // Method 2: Extract plain text content (for simpler PDFs)
    const plainTextMatches = rawText.match(/\/Contents\s*\(([\s\S]*?)\)/g);
    if (plainTextMatches) {
      plainTextMatches.forEach(content => {
        const text = content.replace(/\/Contents\s*\(/, '').replace(/\)$/, '');
        if (text.length > 10) extractedTexts.push(text);
      });
    }

    // Method 3: Look for stream content
    const streamRegex = /stream\s*([\s\S]*?)\s*endstream/g;
    while ((match = streamRegex.exec(rawText)) !== null) {
      const streamContent = match[1];
      // Extract readable ASCII text from stream
      const readable = streamContent.replace(/[^\x20-\x7E\n\r]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (readable.length > 50) {
        extractedTexts.push(readable);
      }
    }

    // Combine and clean extracted text
    let extractedText = extractedTexts.join('\n')
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, '')
      .replace(/\\/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // If no text extracted, try a simpler approach - extract all printable characters
    if (extractedText.length < 100) {
      const simpleExtract = rawText
        .replace(/[^\x20-\x7E\n\r]/g, ' ')
        .replace(/\s+/g, ' ')
        .split(' ')
        .filter(word => word.length > 2 && /^[a-zA-Z]/.test(word))
        .join(' ')
        .trim();
      
      if (simpleExtract.length > extractedText.length) {
        extractedText = simpleExtract;
      }
    }

    console.log("Extracted text length:", extractedText.length);
    console.log("Sample:", extractedText.substring(0, 500));

    if (extractedText.length < 50) {
      return new Response(JSON.stringify({ 
        error: "Could not extract sufficient text from PDF. The PDF might be image-based or protected. Try copying the text manually and using the 'From Text' option.",
        extractedLength: extractedText.length 
      }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ 
      text: extractedText,
      fileName: file.name,
      fileSize: file.size 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error parsing PDF:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
