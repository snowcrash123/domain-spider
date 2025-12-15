const fetch = require('node-fetch');
// for chrome auto test
//const { Builder, By, until } = require('selenium-webdriver');
//const chrome = require('selenium-webdriver/chrome');
const cheerio = require('cheerio');

// 环境变量配置
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const CHECK_INTERVAL_HOURS = process.env.CHECK_INTERVAL_HOURS || 6;

// 检查必要的环境变量
if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID || !RAPIDAPI_KEY) {
    console.error('错误: 缺少必要的环境变量');
    console.error('请设置以下环境变量:');
    console.error('- TELEGRAM_BOT_TOKEN');
    console.error('- TELEGRAM_CHAT_ID');
    console.error('- RAPIDAPI_KEY');
    process.exit(1);
}

const sleep = sec => new Promise(_0x28baf9 => setTimeout(_0x28baf9, sec));

var tgSend = async (msg, html = false) => {
    try {
        const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage?chat_id=${TELEGRAM_CHAT_ID}&text=${encodeURIComponent(msg)}&disable_web_page_preview=True${html ? '&parse_mode=html' : ''}`;
        //msg最大 4096 字符，超过会报错，所以要分段发送
        if (msg.length > 4096) {
            await tgSend(msg.substring(0, 4096), html);
            await tgSend(msg.substring(4096), html);
            return;
        }
        const response = await fetch(url);
        if (!response.ok) {
            console.error('Telegram发送失败:', await response.text());
        }
    } catch (error) {
        console.error('发送Telegram消息时出错:', error);
    }
}

async function fetchPageContent(url) {
    // 设置浏览器选项
    let options = new chrome.Options();
    options.addArguments('--headless');
    options.addArguments('--disable-gpu');
    options.addArguments('--no-sandbox');
    let htmlContent = '';
  
    // 启动浏览器
    let driver = await new Builder()
        .forBrowser('chrome')
        .setChromeOptions(options)
        .build();
  
    try {
        // 请求目标网页
        await driver.get(url);
        // 等待页面加载，并检查标题不是“Human Verification”
        await driver.wait(async () => {
            let title = await driver.getTitle();
            return title !== 'Human Verification';
        }, 10000);
        // 获取页面内容
        htmlContent = await driver.getPageSource();
    } catch (err) {
        console.error('Error fetching page content:', err);
    } finally {
        await driver.quit();
    }
    return htmlContent;
}

async function getProjectsFromListPage() {
    try {
        // 请求的网页链接
        let projectsFromListPage = [];
        await fetch('https://coinmarketcap.com/most-viewed-pages/').then(res => res.text()).then(body => {
            const $ = cheerio.load(body);
            let mostViewedRank = 0;
            $('td a.cmc-link').each(function() {
                ++mostViewedRank;
                const link = 'https://coinmarketcap.com' + $(this).attr('href');
                if (!projectsFromListPage.find(project => project.url == link)) {
                    projectsFromListPage.push({
                        mostViewedRank: (mostViewedRank + 1) / 2,
                        trandingRank: 0,
                        url: link
                    });
                }
            });
        });
        await fetch('https://coinmarketcap.com/trending-cryptocurrencies/').then(res => res.text()).then(body => {
            const $ = cheerio.load(body);
            let trandingRank = 0;
            $('td a.cmc-link').each(function() {
                ++trandingRank;
                const link = 'https://coinmarketcap.com' + $(this).attr('href');
                if (!projectsFromListPage.find(project => project.url == link)) {
                    projectsFromListPage.push({
                        mostViewedRank: 0,
                        trandingRank: (trandingRank + 1) / 2,
                        url: link
                    });
                } else {
                    projectsFromListPage.find(project => project.url == link).trandingRank = Math.floor((trandingRank + 1) / 2);
                }
            });
        });
        return projectsFromListPage;
    } catch (error) {
        console.log(`Can not get project list url, error: ${error}`);
        tgSend(`Can not get project list url, error: ${error}`, true);
    }
}

async function checkDomainStatus(domain, tld = 'io') {
    try {
        const response = await fetch(`https://domainr.p.rapidapi.com/v2/status?domain=${domain}.${tld}`, {
            method: 'GET',
            headers: {
                'X-RapidAPI-Key': RAPIDAPI_KEY,
                'X-RapidAPI-Host': 'domainr.p.rapidapi.com'
            }
        });
        
        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status}`);
        }
        
        const result = await response.json();
        return result.status[0].summary;
    } catch (error) {
        console.log(`无法获取 ${domain}.${tld} 的状态，错误: ${error}`);
        await tgSend(`无法获取 ${domain}.${tld} 的状态，错误: ${error}`, true);
        return 'unknown';
    }
}

async function getProjectData(url) {
    try {
        let projectData;
        await fetch(url).then(res => res.text()).then(body => {
            const $ = cheerio.load(body);
            let projectDataString = $('#__NEXT_DATA__').html();
            projectData = JSON.parse(projectDataString).props.pageProps.info || JSON.parse(projectDataString).props.pageProps.detailRes.detail;
        });
        return {
            id: projectData.id,
            name: projectData.name,
            symbol: projectData.symbol,
            website: projectData.urls.website[0],
            watchListRanking: projectData.watchListRanking,
            price: projectData.statistics.price
        }
    }
    catch (error) {
        console.log(`Can not fetch the data of ${url}, erorr: ${error}`);
        tgSend(`Can not fetch the data of ${url}, erorr: ${error}`, true);
    }
}

async function checkTrendProjectDomainStatus() {
    console.log(new Date().toLocaleString(), 'Start checking domain status...');
    tgSend('Start checking domain status...', true);
    console.log('Fetching project list...');
    console.log("----------------------------------");
    let projectsFromListPage = await getProjectsFromListPage();
    await sleep(2000);
    let i = 0;
    for (project of projectsFromListPage) {
        console.log(`(${++i}/${projectsFromListPage.length}) Fetching ${project.url}`);
        let projectData = await getProjectData(project.url);
        projectData.mostViewedRank = project.mostViewedRank;
        projectData.trandingRank = project.trandingRank;
        if (!projectData.website) {
            console.log(`(${i}/${projectsFromListPage.length}) ${projectData.name} has no website, skip...`);
            continue;
        }
        let domain;
        let pattern = /^(https?:\/\/)?(([a-zA-Z0-9-]+\.)+)?([a-zA-Z0-9-]+\.[a-zA-Z]{2,})(\/.*)?$/;
        let match = projectData.website.match(pattern);
        if (projectData.website.match(pattern) && match[4]) domain = match[4];
        domain = domain.split('.');
        let status = domain[1] == 'io' ? 'active' : await checkDomainStatus(domain[0],'io');
        let msg = `Project Name: ${projectData.name}\nWebsite: ${projectData.website}\nMost Viewed Rank: ${projectData.mostViewedRank}\nTranding Rank: ${projectData.trandingRank}\nWatch List Rank: ${projectData.watchListRanking}\n${domain[0]}.io Status: ${status}`;
        console.log("----------------------------------");
        if (status != 'active' || domain[1] == 'ai') await tgSend(msg, true);
        await sleep(2000);
    }
    console.log("Checking end, wait for the next hour...");
    console.log("----------------------------------");
    tgSend('Checking end, wait for the next hour...', true);
}

async function getProjectUrlsFromRootData() {
    const url = 'https://cn.rootdata.com/Projects?evalSort=2';
    const response = await fetch(url);
    const body = await response.text();
    // for chrome auto test
    //const body = await fetchPageContent(url);
    const $ = cheerio.load(body);
    const links = [];
    const regex = /^data-v-[a-z0-9]{8}$/i;
    $('a').each((index, element) => {
        const attributes = element.attribs;
        for (let attr in attributes) {
            if (regex.test(attr)) {
                let link = $(element).attr('href');
                const match = link.match(/\/Projects\/detail\//);
                if (match) {
                    link = 'https://cn.rootdata.com' + link;
                    links.push(link);    
                }
            }
        }
    });
    // Remove duplicates
    const uniqueLinks = [...new Set(links)];
    return uniqueLinks;    
}

async function getRootDataProjectInfo(url) {
    const response = await fetch(url);
    const body = await response.text();
    const $ = cheerio.load(body);
    // name
    let name = $('meta[property="twitter:title"]').attr('content');
    // website
    const match = body.match(/website:"(.*?)"/);
    let website = "na";
    if (match) website = match[1].replace(/\\u002F/g, '/');
    if (website == "na") website = $('div.links.d-flex.flex-row.flex-wrap').find('div').first().find('a').attr('href') || "na";
    if (website.includes('x.com') || website.includes('twitter.com')) website = "na";
    // twitter
    let twitterUrl = "na";
    const twitterMatch = body.match(/twitterUrl:"(.*?)"/);
    if (twitterMatch) twitterUrl = twitterMatch[1].replace(/\\u002F/g, '/');
    if (twitterUrl == "na") twitterUrl = $('div.links.d-flex.flex-row.flex-wrap').find('div').first().find('a').attr('href') || "na";
    if (!twitterUrl.includes('x.com') && !twitterUrl.includes('twitter.com')) twitterUrl = "na";
    return {website: website, name: name, twitter: twitterUrl};
}

async function checkRootDataProject() {
    console.log(new Date().toLocaleString(), 'Start checking domain status...');
    tgSend('Start checking domain status...', true);
    console.log('Fetching project list...');
    console.log("----------------------------------");
    let rootDataProjectUrls = await getProjectUrlsFromRootData();
    console.log(rootDataProjectUrls);

    await sleep(2000);
    let i = 0;
    for (projectUrl of rootDataProjectUrls) {
        console.log(`(${++i}/${rootDataProjectUrls.length}) Fetching ${projectUrl}`);
        let projectData = await getRootDataProjectInfo(projectUrl);
        let msg = `${i} - ${projectData.name}\nWebsite: ${projectData.website}\nTwitter: ${projectData.twitter}`;
        if (projectData.website != "na") {
            let domain;
            let pattern = /^(https?:\/\/)?(([a-zA-Z0-9-]+\.)+)?([a-zA-Z0-9-]+\.[a-zA-Z]{2,})(\/.*)?$/;
            let match = projectData.website.match(pattern);
            if (projectData.website.match(pattern) && match[4]) domain = match[4];
            domain = domain.split('.');
            let dotIoStatus = domain[1] == 'io' ? 'active' : await checkDomainStatus(domain[0], 'io');
            let dotComStatus = domain[1] == 'com' ? 'active' : await checkDomainStatus(domain[0], 'com');
            msg = msg + `\n${domain[0]}.io → ${dotIoStatus}\n${domain[0]}.com → ${dotComStatus}`;
        }
        console.log("----------------------------------");
        //if (dotIoStatus != 'active' || dotComStatus != 'active' || domain[1] == 'ai' || domain[1] == 'fi' || domain[1] == 'com' || domain[1] == 'io') 
        await tgSend(msg, true);
        await sleep(2000);
    }
    console.log("Checking end, wait for the next hour...");
    console.log("----------------------------------");
    tgSend('Checking end, wait for the next hour...', true);
}

// 优雅关闭处理
process.on('SIGTERM', () => {
    console.log('收到SIGTERM信号，正在优雅关闭...');
    process.exit(0);
});

process.on('SIGINT', () => {
    console.log('收到SIGINT信号，正在优雅关闭...');
    process.exit(0);
});

// 启动应用
(async () => {
    console.log(`Domain Spider 启动于 ${new Date().toLocaleString()}`);
    console.log(`检查间隔: ${CHECK_INTERVAL_HOURS} 小时`);
    
    await tgSend(`🚀 Domain Spider 已启动\n检查间隔: ${CHECK_INTERVAL_HOURS} 小时`, true);
    
    while (true) {
        try {
            //await checkTrendProjectDomainStatus();
            await checkRootDataProject();
            console.log(`等待 ${CHECK_INTERVAL_HOURS} 小时后进行下次检查...`);
            await sleep(1000 * 60 * 60 * CHECK_INTERVAL_HOURS);
        } catch (error) {
            console.error('运行时发生错误:', error);
            await tgSend(`❌ 运行时发生错误: ${error.message}`, true);
            // 等待5分钟后重试
            await sleep(300000);
        }
    }
})().catch(async (error) => {
    console.error('应用启动失败:', error);
    await tgSend(`💥 应用启动失败: ${error.message}`, true);
    process.exit(1);
});
