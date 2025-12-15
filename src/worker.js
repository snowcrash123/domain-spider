import * as cheerio from 'cheerio';

// Helper: Sleep function (use sparingly in Workers due to execution time limits)
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper: Send Telegram Message
async function tgSend(env, msg, html = false) {
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
        console.error('Missing Telegram config');
        return;
    }

    try {
        const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
        // Split message if too long
        if (msg.length > 4096) {
            await tgSend(env, msg.substring(0, 4096), html);
            await tgSend(env, msg.substring(4096), html);
            return;
        }

        const params = {
            chat_id: env.TELEGRAM_CHAT_ID,
            text: msg,
            disable_web_page_preview: true,
        };
        if (html) params.parse_mode = 'html';

        const response = await fetch(url + '?' + new URLSearchParams(params).toString(), {
            method: 'POST' // Use POST typically for better compatibility with long text, though GET works too
        });

        if (!response.ok) {
            console.error('Telegram send failed:', await response.text());
        } else {
            // Consume body to prevent stalled connection warning
            await response.text();
        }
    } catch (error) {
        console.error('Error sending Telegram message:', error);
    }
}

// Helper: Check Domain Status via RapidAPI
async function checkDomainStatus(env, domain, tld = 'io') {
    if (!env.RAPIDAPI_KEY) {
        console.error('Missing RAPIDAPI_KEY');
        return 'unknown';
    }

    const domainKey = `${domain}.${tld}`;

    // 1. Try to get from Cache (KV)
    if (env.DOMAIN_CACHE) {
        try {
            const cachedStatus = await env.DOMAIN_CACHE.get(domainKey);
            if (cachedStatus === 'active') {
                console.log(`Cache Hit for ${domainKey}: active`);
                return 'active';
            }
        } catch (e) {
            console.error(`Cache Read Error for ${domainKey}:`, e);
        }
    }

    // 2. Fetch from API
    try {
        const response = await fetch(`https://domainr.p.rapidapi.com/v2/status?domain=${domainKey}`, {
            method: 'GET',
            headers: {
                'X-RapidAPI-Key': env.RAPIDAPI_KEY,
                'X-RapidAPI-Host': 'domainr.p.rapidapi.com'
            }
        });

        if (!response.ok) {
            throw new Error(`API Request Failed: ${response.status}`);
        }

        const result = await response.json();
        const status = result.status && result.status[0] ? result.status[0].summary : 'unknown';

        // 3. Write to Cache if 'active'
        if (status === 'active' && env.DOMAIN_CACHE) {
            try {
                // Cache for 24 hours (86400 seconds)
                await env.DOMAIN_CACHE.put(domainKey, 'active', { expirationTtl: 86400 });
                console.log(`Cached 'active' status for ${domainKey}`);
            } catch (e) {
                console.error(`Cache Write Error for ${domainKey}:`, e);
            }
        } else {
            // Ensure we clean up if it WAS active but now isn't (though expired would require re-fetch anyway)
            // But if we just fetched and it's NOT active, we don't cache it, so we'll check again next time.
            // This matches requirement: "if not active... don't cache, always check api"
        }

        return status;
    } catch (error) {
        console.log(`Failed to check ${domainKey}: ${error}`);
        return 'unknown';
    }
}

// Logic: Get Project URLs from RootData
async function getProjectUrlsFromRootData() {
    const url = 'https://cn.rootdata.com/Projects?evalSort=2';
    // User-Agent is sometimes needed for scraping
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.4896.127 Safari/537.36'
        }
    });

    if (!response.ok) throw new Error(`Failed to fetch RootData: ${response.status}`);

    const body = await response.text();
    const $ = cheerio.load(body);
    const links = [];
    const regex = /^data-v-[a-z0-9]{8}$/i;

    $('a').each((index, element) => {
        const attributes = element.attribs;
        for (let attr in attributes) {
            if (regex.test(attr)) {
                let link = $(element).attr('href');
                if (link && link.includes('/Projects/detail/')) {
                    if (!link.startsWith('http')) {
                        link = 'https://cn.rootdata.com' + link;
                    }
                    links.push(link);
                }
            }
        }
    });

    return [...new Set(links)]; // Deduplicate
}

// Logic: Get RootData Project Info
async function getRootDataProjectInfo(url) {
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.4896.127 Safari/537.36'
        }
    });
    const body = await response.text();
    const $ = cheerio.load(body);

    // name
    let name = $('meta[property="twitter:title"]').attr('content') || "Unknown";

    // website
    // Improved scraping logic - sometimes data is in scripts or specific divs
    // Trying to match original logic but adapting to potential HTML changes
    let website = "na";

    // Try regex match first (legacy method)
    const match = body.match(/website:"(.*?)"/);
    if (match) {
        website = match[1].replace(/\\u002F/g, '/');
    }

    // Fallback if regex failed or returned "na"
    if (website === "na" || !website) {
        // Try finding the first link in the links section
        const linkElem = $('div.links.d-flex.flex-row.flex-wrap').find('div').first().find('a');
        if (linkElem.length > 0) {
            website = linkElem.attr('href');
        }
    }

    // Safety check
    if (!website) website = "na";
    if (website.includes('x.com') || website.includes('twitter.com')) website = "na";

    // twitter
    let twitterUrl = "na";
    const twitterMatch = body.match(/twitterUrl:"(.*?)"/);
    if (twitterMatch) {
        twitterUrl = twitterMatch[1].replace(/\\u002F/g, '/');
    }
    // Fallback for twitter
    if (twitterUrl === "na" || !twitterUrl) {
        // This is a rough guess based on typical layout, might need adjustment
        // Ideally we look for 'twitter' or 'x.com' icon/link specifically
        $('a').each((i, el) => {
            const href = $(el).attr('href');
            if (href && (href.includes('twitter.com') || href.includes('x.com'))) {
                twitterUrl = href;
                return false; // break
            }
        })
    }

    return { website: website, name: name, twitter: twitterUrl };
}

// Main Job: Check RootData
async function processOneProject(env, i, projectUrl) {
    try {
        const projectData = await getRootDataProjectInfo(projectUrl);

        if (projectData.website !== "na") {
            let domain = null;
            const pattern = /^(https?:\/\/)?(([a-zA-Z0-9-]+\.)+)?([a-zA-Z0-9-]+\.[a-zA-Z]{2,})(\/.*)?$/;
            const match = projectData.website.match(pattern);

            if (match && match[4]) {
                domain = match[4];
            }

            if (domain) {
                const parts = domain.split('.');
                const domainName = parts[0];
                const checkIo = parts[parts.length - 1] !== 'io';
                const checkCom = parts[parts.length - 1] !== 'com';

                let msg = `${i + 1} - ${projectData.name}\nWebsite: ${projectData.website}\nTwitter: ${projectData.twitter}`;

                if (checkIo) {
                    const status = await checkDomainStatus(env, domainName, 'io');
                    msg += `\n${domainName}.io → ${status}`;
                }

                if (checkCom) {
                    const status = await checkDomainStatus(env, domainName, 'com');
                    msg += `\n${domainName}.com → ${status}`;
                }

                return msg;
            }
        }
        return null;
    } catch (pError) {
        console.error(`Error processing ${projectUrl}:`, pError);
        return null;
    }
}



async function checkRootDataProject(env, batchIndex = 0) {
    console.log(`Start checking RootData projects (Batch ${batchIndex + 1})...`);
    try {
        let rootDataProjectUrls = await getProjectUrlsFromRootData();

        // Define batch size (10 as requested)
        const BATCH_SIZE = 10;
        const start = batchIndex * BATCH_SIZE;
        const end = start + BATCH_SIZE;

        // Safety check
        if (start >= rootDataProjectUrls.length) {
            console.log("Batch index out of range or no more items.");
            return;
        }

        // Slice the array for this batch
        const batchUrls = rootDataProjectUrls.slice(start, end);
        console.log(`Checking ${batchUrls.length} projects (Index ${start} to ${start + batchUrls.length})...`);

        // Process this SINGLE batch concurrently
        // No need for a loop of batches anymore, this run IS the batch
        // But we still want to keep result ordering

        const results = await Promise.all(batchUrls.map((url, index) => processOneProject(env, start + index, url)));

        // Send messages in order
        for (const msg of results) {
            if (msg) {
                await tgSend(env, msg, true);
                await sleep(100);
            }
        }

    } catch (e) {
        console.error("Error in checkRootDataProject:", e);
        await tgSend(env, `❌ Check Error: ${e.message}`, true);
    }
}

export default {
    // Cron Trigger Handler
    async scheduled(event, env, ctx) {
        // Determine batch based on minute: 0, 1, 2
        const minute = new Date(event.scheduledTime).getMinutes();

        // Minute 0 -> Batch 0
        // Minute 1 -> Batch 1
        // Minute 2 -> Batch 2

        // Use modulo to be safe if cron runs at odd times, but strictly we want 0,1,2
        const batchIndex = minute % 10;

        // Only run for 0, 1, 2
        if (batchIndex > 2) {
            console.log(`Skipping execution for minute ${minute}`);
            return;
        }

        ctx.waitUntil(checkRootDataProject(env, batchIndex));
    },

    // HTTP Handler (for Manual Trigger / Debug)
    async fetch(request, env, ctx) {
        // Log all incoming requests for debugging
        console.log(`Incoming HTTP Request: ${request.method} ${request.url}`);

        try {
            const url = new URL(request.url);

            // Health check to verify imports and basic runtime
            if (url.pathname === '/health') {
                try {
                    const $ = cheerio.load('<h2 class="title">Hello world</h2>');
                    return new Response(`OK. Cheerio version: ${$.text() === 'Hello world' ? 'Working' : 'Broken'}`, { status: 200 });
                } catch (e) {
                    return new Response(`Health Check Failed: ${e.message}\n${e.stack}`, { status: 500 });
                }
            }

            if (url.pathname === '/trigger') {
                // Support manual batch triggering: ?batch=0, ?batch=1, ?batch=2
                const batchParam = url.searchParams.get('batch');
                let batchIndex = 0;
                if (batchParam) batchIndex = parseInt(batchParam);

                console.log(`Triggering check for Batch ${batchIndex}...`);

                ctx.waitUntil(
                    checkRootDataProject(env, batchIndex).catch(err => {
                        console.error("Async Check Failed:", err);
                    })
                );
                return new Response(`Manual Trigger Started (Batch ${batchIndex}). Check logs/Telegram.`, { status: 200 });
            }

            return new Response("Domain Spider Worker is running. Access /trigger?batch=0 to test.", { status: 200 });
        } catch (err) {
            return new Response(`Worker Fatal Error: ${err.message}\n${err.stack}`, { status: 500 });
        }
    }
};
