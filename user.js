/**
 * GitPorto Engine v2.0 - Technical Identity
 * Maximum Performance & Visual Fidelity
 */

const app = {
    user: window.location.pathname.split('/').filter(p => p !== '').pop(),
    pass: null,
    reposData: [],

    async init() {
        if (!this.user || this.user === 'user.html' || this.user === 'index.html') {
            return window.location.href = '/';
        }

        console.log("System initialization...");

        try {
            const res = await fetch(`api.php?action=fetch&user=${this.user}`);
            const data = await res.json();
            
            if (data.error) throw new Error(data.error);
            
            this.reposData = data.repos;
            this.render(data);
            
            // Efek typewriter dihapus, teks muncul normal melalui fungsi render()
        } catch (e) {
            console.error("Critical Failure:", e);
            window.location.href = '/';
        }
    },

    render(data) {
        // 1. Sidebar Dynamic Rendering
        document.getElementById('avatar').src = data.profile.avatar_url;
        document.getElementById('hero-title').innerText = data.title;
        document.getElementById('gh-user').innerText = "@" + data.profile.login;
        document.getElementById('gh-loc').innerText = data.profile.location || "Remote Workspace";
        document.getElementById('hero-bio').innerText = data.story;
        
        // Link GitHub dinamis
        const githubUser = data.profile.login;
        const ghLinkText = document.getElementById('gh-link-text');
        const ghLinkUrl = document.getElementById('gh-link-url');
        if (ghLinkText) ghLinkText.innerText = githubUser;
        if (ghLinkUrl) ghLinkUrl.href = `https://github.com/${githubUser}`;

        // Number Formatter (1500 -> 1.5k)
        const formatNum = (num) => num > 999 ? (num / 1000).toFixed(1) + 'k' : num;
        document.getElementById('gh-followers').innerText = formatNum(data.profile.followers);
        document.getElementById('gh-following').innerText = formatNum(data.profile.following);

        // 2. Activity Chart Integration
        document.getElementById('gh-chart').innerHTML = `
            <img src="https://ghchart.rshah.org/1d9bf0/${data.profile.login}" 
                 alt="Activity Grid" 
                 class="opacity-0 transition-opacity duration-700" 
                 onload="this.classList.remove('opacity-0')">
        `;

        // 3. Project Feed (Optimized map)
        const list = document.getElementById('repo-list');
        if (data.repos.length === 0) {
            list.innerHTML = '<div class="p-10 text-center text-gray-500   tracking-widest">// No Public Modules Found</div>';
            return;
        }

        list.innerHTML = data.repos.map((r, index) => `
            <div onclick="app.openProject(${index})" class="tweet-card p-6 flex gap-5 animate-in slide-in-from-bottom-4 duration-500">
                <div class="w-12 h-12 rounded-full border border-gray flex-shrink-0 overflow-hidden shadow-lg bg-zinc-900">
                    <img src="${data.profile.avatar_url}" class="w-full h-full object-cover grayscale hover:grayscale-0 transition-all">
                </div>
                
                <div class="flex-1 flex flex-col text-left">
                    <div class="flex items-center justify-between mb-2">
                        <div class="flex items-center gap-1">
                            <span class="font-black text-white hover:underline tracking-tight">
                                ${data.profile.name || data.profile.login}
                            </span>
                            <span class="text-gray-500 text-sm font-medium">
                                @${data.profile.login} · ${new Date(r.pushed_at).getFullYear()}
                            </span>
                        </div>
                        <i class="fa-solid fa-ellipsis text-gray-600 hover:text-white transition"></i>
                    </div>
                    
                    <div class="mb-5">
                        <h3 class="text-lg font-black text-blue-400 mb-2 leading-tight   tracking-tighter">
                            #${r.name.replace(/[-_]/g, ' ')}
                        </h3>
                        <p class="text-[15px] text-gray-300 leading-relaxed mb-4 line-clamp-2">
                            ${r.description || 'System architectural implementation for high-performance modules.'}
                        </p>
                        
                        <div class="bg-zinc-950 border border-gray rounded-xl p-4 flex flex-col gap-2 mb-4 hover:border-zinc-700 transition">
                            <span class="text-[10px] font-black text-gray-500  tracking-widest">Metadata_Node</span>
                            <div class="flex justify-between items-center">
                                <span class="text-xs font-bold text-gray-300">
                                    <i class="fa-solid fa-code mr-2 text-blue-500"></i>${r.language || 'Binary'}
                                </span>
                                <span class="text-[10px] font-mono text-gray-600">${r.node_id.substring(0, 10)}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="flex justify-between items-center text-gray-500 text-xs font-bold mt-2 pr-4">
                        <div class="flex items-center gap-6">
                            <span class="hover:text-yellow-500 transition"><i class="fa-regular fa-star mr-2"></i>${r.stargazers_count}</span>
                            <span class="hover:text-green-500 transition"><i class="fa-solid fa-code-fork mr-2"></i>${r.forks_count || 0}</span>
                            <span class="hover:text-blue-500 transition"><i class="fa-regular fa-comment mr-2"></i>Details</span>
                        </div>
                        <span class="text-blue-500  tracking-widest text-[10px] group flex items-center">
                            Analyze <i class="fa-solid fa-chevron-right ml-1 group-hover:translate-x-1 transition-transform"></i>
                        </span>
                    </div>
                </div>
            </div>
        `).join('');

        document.getElementById('footer-text').innerText = data.footer;
    },

    // --- MODAL SYSTEM ---

    async openProject(index) {
        const r = this.reposData[index];
        if(!r) return;

        // Populate Modal (Fast)
        document.getElementById('modal-title-path').innerText = `root / ${this.user} / ${r.name.toLowerCase()}`;
        document.getElementById('modal-title').innerText = r.name.replace(/[-_]/g, ' ');
        document.getElementById('modal-desc').innerText = r.description || "System module development with architectural integrity.";
        document.getElementById('modal-lang').innerText = r.language || "Binary";
        document.getElementById('modal-stars').innerText = r.stargazers_count;
        document.getElementById('modal-forks').innerText = r.forks_count;
        document.getElementById('modal-issues').innerText = r.open_issues_count;
        document.getElementById('modal-license-tag').innerHTML = `<i class="fa-solid fa-shield-check mr-2"></i> ${r.license ? r.license.spdx_id : 'NO_LICENSE'}`;
        document.getElementById('modal-link').href = r.html_url;
        document.getElementById('modal-year').innerText = "V.2026 / SYNCED: " + new Date(r.pushed_at).getFullYear();

        document.getElementById('btn-copy-clone').onclick = () => {
            navigator.clipboard.writeText(`git clone ${r.clone_url}`);
            const btn = document.getElementById('btn-copy-clone');
            const original = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-check text-green-500"></i> LINK_COPIED';
            btn.classList.add('border-green-500/50');
            setTimeout(() => {
                btn.innerHTML = original;
                btn.classList.remove('border-green-500/50');
            }, 2000);
        };

        // Open & Prevent Scroll
        const modal = document.getElementById('modal-project');
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';

        // Dynamic Tree (Async)
        const tree = document.getElementById('modal-tree');
        tree.innerHTML = '<p class="animate-pulse text-blue-400 font-mono text-[10px]">// INDEXING_REMOTE_FS...</p>';

        try {
            const res = await fetch(`https://api.github.com/repos/${this.user}/${r.name}/contents`);
            const files = await res.json();
            
            if (Array.isArray(files)) {
                files.sort((a, b) => (b.type === 'dir') - (a.type === 'dir'));
                tree.innerHTML = files.slice(0, 12).map(f => {
                    const icon = f.type === 'dir' 
                        ? '<i class="fa-solid fa-folder text-yellow-600 mr-3"></i>' 
                        : '<i class="fa-solid fa-file-code text-blue-400 mr-3"></i>';
                    return `<p class="flex items-center py-1 hover:text-white transition-colors cursor-default">${icon}${f.name}</p>`;
                }).join('');
                
                if(files.length > 12) tree.innerHTML += `<p class="mt-4 text-zinc-600  tracking-widest text-[10px]">// + ${files.length - 12} SUBFILES_REDACTED</p>`;
            }
        } catch (e) {
            tree.innerHTML = '<p class="text-red-500 font-mono text-[10px]">// ERROR: FS_ACCESS_DENIED</p>';
        }
    },

    closeProject() {
        document.getElementById('modal-project').classList.add('hidden');
        document.body.style.overflow = 'auto';
    },

    // --- AUTH & SECURITY ---

    showLogin() {
        document.getElementById('modal-login').classList.remove('hidden');
        document.getElementById('login-pass').focus();
    },

    hideLogin() {
        document.getElementById('modal-login').classList.add('hidden');
    },

    async verify() {
        const p = document.getElementById('login-pass').value;
        const btn = event.target;
        btn.innerText = "AUTHENTICATING...";
        
        try {
            const res = await fetch(`api.php?action=verify&user=${this.user}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: p })
            });
            const data = await res.json();

            if (data.success) {
                this.pass = p;
                this.hideLogin();
                this.enableAdminMode();
            } else {
                alert("ACCESS_DENIED: Critical authentication failure.");
                btn.innerText = "Verify Identity";
            }
        } catch (e) {
            alert("NETWORK_ERR: Server unreachable.");
            btn.innerText = "Verify Identity";
        }
    },

    enableAdminMode() {
        document.getElementById('edit-indicator').classList.remove('hidden');
        document.getElementById('login-zone').classList.add('hidden');
        document.querySelectorAll('.edit-btn').forEach(btn => btn.classList.remove('hidden'));
    },

    // --- CMS CORE ---

    enableEdit(id) {
        const el = document.getElementById(id);
        el.contentEditable = "true";
        el.classList.add('edit-active', 'ring-2', 'ring-blue-500/50');
        el.focus();

        el.onblur = () => {
            el.contentEditable = "false";
            el.classList.remove('edit-active', 'ring-2', 'ring-blue-500/50');
            this.save(id, el.innerText);
        };

        el.onkeydown = (e) => {
            if (e.key === 'Enter' && id !== 'hero-bio') {
                e.preventDefault();
                el.blur();
            }
        };
    },

    async save(key, content) {
        const saveStatus = document.getElementById('save-status');
        saveStatus.classList.remove('hidden');

        try {
            const res = await fetch(`api.php?action=save_edit&user=${this.user}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: this.pass, key: key, content: content })
            });
            const data = await res.json();
            if (!data.success) throw new Error();
        } catch (e) {
            alert("CMS_SYNC_FAILED: Unauthorized or lost connection.");
            location.reload();
        } finally {
            setTimeout(() => saveStatus.classList.add('hidden'), 1000);
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    app.init();
});