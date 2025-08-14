// LifeSkillTree - 我的世界风格技能成就系统

class SkillTreeManager {
    constructor() {
        this.skills = [];
        this.canvas = document.getElementById('skillCanvas');
        this.selectedSkill = null;
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        this.initializeEventListeners();
        this.checkFirstVisit();
        this.loadSkills();
        this.renderSkillTree();
        this.updateStatistics();
    }

    initializeEventListeners() {
        // 控制按钮
        document.getElementById('addSkillBtn').addEventListener('click', () => {
            this.showSkillModal();
        });

        document.getElementById('exportBtn').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importFile').click();
        });

        document.getElementById('resetViewBtn').addEventListener('click', () => {
            this.resetView();
        });

        document.getElementById('clearAllBtn').addEventListener('click', () => {
            this.clearAll();
        });

        // 模态框
        document.getElementById('closeModal').addEventListener('click', () => {
            this.hideSkillModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.hideSkillModal();
        });

        document.getElementById('addSkillForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addSkill();
        });

        // 文件导入
        document.getElementById('importFile').addEventListener('change', (e) => {
            this.importData(e);
        });

        // 画布事件
        this.canvas.addEventListener('mousedown', (e) => {
            this.handleCanvasMouseDown(e);
        });

        document.addEventListener('mousemove', (e) => {
            this.handleCanvasMouseMove(e);
        });

        document.addEventListener('mouseup', () => {
            this.handleCanvasMouseUp();
        });

        // 点击模态框外部关闭
        document.getElementById('skillModal').addEventListener('click', (e) => {
            if (e.target.id === 'skillModal') {
                this.hideSkillModal();
            }
        });

        // 欢迎模态框事件
        document.getElementById('closeWelcomeModal').addEventListener('click', () => {
            this.hideWelcomeModal();
        });

        document.getElementById('startBtn').addEventListener('click', () => {
            this.hideWelcomeModal();
        });

        // 点击欢迎模态框外部关闭
        document.getElementById('welcomeModal').addEventListener('click', (e) => {
            if (e.target.id === 'welcomeModal') {
                this.hideWelcomeModal();
            }
        });
    }

    showSkillModal() {
        const modal = document.getElementById('skillModal');
        modal.style.display = 'block';
        this.updateParentSelect();
    }

    hideSkillModal() {
        const modal = document.getElementById('skillModal');
        modal.style.display = 'none';
        document.getElementById('addSkillForm').reset();
    }

    checkFirstVisit() {
        const hasVisited = localStorage.getItem('lifeSkillTreeVisited');
        if (!hasVisited) {
            // 标记为已访问
            localStorage.setItem('lifeSkillTreeVisited', 'true');
            // 显示欢迎消息
            setTimeout(() => {
                this.showWelcomeModal();
            }, 500); // 延迟500ms显示，确保页面完全加载
        }
    }

    showWelcomeModal() {
        const modal = document.getElementById('welcomeModal');
        modal.style.display = 'block';
    }

    hideWelcomeModal() {
        const modal = document.getElementById('welcomeModal');
        modal.style.display = 'none';
    }

    updateParentSelect() {
        const select = document.getElementById('skillParent');
        select.innerHTML = '<option value="">无（根技能）</option>';
        
        // 按层级分组显示技能
        const rootSkills = this.skills.filter(skill => !skill.parentId);
        const childSkills = this.skills.filter(skill => skill.parentId);
        
        // 添加根技能
        rootSkills.forEach(skill => {
            const option = document.createElement('option');
            option.value = skill.id;
            option.textContent = `🌳 ${skill.name}`;
            select.appendChild(option);
        });
        
        // 添加子技能（按父级分组）
        const parentGroups = {};
        childSkills.forEach(skill => {
            if (!parentGroups[skill.parentId]) {
                parentGroups[skill.parentId] = [];
            }
            parentGroups[skill.parentId].push(skill);
        });
        
        Object.keys(parentGroups).forEach(parentId => {
            const parent = this.skills.find(s => s.id === parentId);
            if (parent) {
                // 添加父级标题
                const groupOption = document.createElement('option');
                groupOption.disabled = true;
                groupOption.textContent = `  └─ ${parent.name} 的子技能：`;
                select.appendChild(groupOption);
                
                // 添加该父级的子技能
                parentGroups[parentId].forEach(skill => {
                    const option = document.createElement('option');
                    option.value = skill.id;
                    option.textContent = `    📄 ${skill.name}`;
                    select.appendChild(option);
                });
            }
        });
    }

    addSkill() {
        const name = document.getElementById('skillName').value;
        const description = document.getElementById('skillDescription').value;
        const parentId = document.getElementById('skillParent').value;
        const icon = document.getElementById('skillIcon').value;

        const skill = {
            id: Date.now().toString(),
            name: name,
            description: description,
            parentId: parentId || null,
            icon: icon,
            completed: false,
            x: Math.random() * 400 + 50,
            y: Math.random() * 300 + 50
        };

        this.skills.push(skill);
        this.saveSkills();
        this.renderSkillTree();
        this.updateStatistics();
        this.resetView(); // 自动重置视图
        this.hideSkillModal();
    }

    deleteSkill(skillId) {
        if (confirm('确定要删除这个技能吗？这将同时删除所有子技能。')) {
            // 递归删除子技能
            this.deleteSkillRecursive(skillId);
            this.saveSkills();
            this.renderSkillTree();
            this.updateStatistics();
            this.clearSkillInfo();
        }
    }

    deleteSkillRecursive(skillId) {
        // 删除子技能
        const childSkills = this.skills.filter(skill => skill.parentId === skillId);
        childSkills.forEach(child => this.deleteSkillRecursive(child.id));
        
        // 删除当前技能
        this.skills = this.skills.filter(skill => skill.id !== skillId);
    }

    toggleSkillCompletion(skillId) {
        const skill = this.skills.find(s => s.id === skillId);
        if (skill && !this.isSkillLocked(skill)) {
            skill.completed = !skill.completed;
            
            // 添加解锁动画
            if (skill.completed) {
                const nodeElement = document.querySelector(`[data-skill-id="${skillId}"]`);
                if (nodeElement) {
                    nodeElement.classList.add('unlocking');
                    setTimeout(() => {
                        nodeElement.classList.remove('unlocking');
                    }, 600);
                }
                this.showUnlockNotification(skill);
            }
            
            this.saveSkills();
            this.renderSkillTree();
            this.updateStatistics();
            this.updateSkillInfo(skill);
            
            // 检查父节点是否应该自动完成
            this.checkParentCompletion(skill.parentId);
        }
    }

    checkParentCompletion(parentId) {
        if (!parentId) return;
        
        const parent = this.skills.find(s => s.id === parentId);
        if (parent && !parent.completed) {
            const childSkills = this.skills.filter(s => s.parentId === parentId);
            if (childSkills.length > 0 && childSkills.every(child => child.completed)) {
                // 所有子节点都完成了，自动完成父节点
                parent.completed = true;
                this.showUnlockNotification(parent);
                this.saveSkills();
                this.renderSkillTree();
                this.updateStatistics();
                
                // 递归检查上级父节点
                this.checkParentCompletion(parent.parentId);
            }
        }
    }

    isSkillLocked(skill) {
        // 如果是父节点（有子节点），需要所有子节点完成才能解锁
        const childSkills = this.skills.filter(s => s.parentId === skill.id);
        if (childSkills.length > 0) {
            return !childSkills.every(child => child.completed);
        }
        
        // 如果是子节点，可以直接完成
        if (skill.parentId) {
            return false;
        }
        
        // 既不是父节点也不是子节点的根节点，可以直接完成
        return false;
    }

    showUnlockNotification(skill) {
        const notification = document.createElement('div');
        notification.className = 'unlock-notification';
        notification.innerHTML = `
            <div class="notification-content">
                <h4>🎉 成就解锁！</h4>
                <p>${skill.name} 已完成</p>
            </div>
        `;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(145deg, #4CAF50, #45a049);
            color: white;
            padding: 20px;
            border-radius: 8px;
            border: 3px solid #2E7D32;
            box-shadow: 0 6px 0 rgba(46,125,50,0.5), 0 8px 16px rgba(0,0,0,0.3);
            z-index: 1001;
            font-family: 'VT323', monospace;
            font-size: 18px;
            text-shadow: 1px 1px 2px rgba(0,0,0,0.8);
            animation: slideIn 0.5s ease-out;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    handleCanvasMouseDown(e) {
        const skillNode = e.target.closest('.skill-node');
        if (skillNode) {
            const skillId = skillNode.dataset.skillId;
            const skill = this.skills.find(s => s.id === skillId);
            
            if (skill) {
                if (e.button === 0) { // 左键点击
                    if (e.ctrlKey || e.metaKey) {
                        // Ctrl+点击拖拽
                        this.startDragging(skill, e);
                    } else {
                        // 普通点击切换完成状态
                        this.toggleSkillCompletion(skillId);
                    }
                    this.selectSkill(skill);
                } else if (e.button === 2) { // 右键
                    e.preventDefault();
                    this.selectSkill(skill);
                }
            }
        } else {
            // 点击空白区域取消选择
            this.clearSkillInfo();
        }
    }

    startDragging(skill, e) {
        this.isDragging = true;
        this.selectedSkill = skill;
        const rect = this.canvas.getBoundingClientRect();
        this.dragOffset.x = e.clientX - rect.left - skill.x;
        this.dragOffset.y = e.clientY - rect.top - skill.y;
        this.canvas.style.cursor = 'grabbing';
    }

    handleCanvasMouseMove(e) {
        if (this.isDragging && this.selectedSkill) {
            const rect = this.canvas.getBoundingClientRect();
            const newX = e.clientX - rect.left - this.dragOffset.x;
            const newY = e.clientY - rect.top - this.dragOffset.y;
            
            this.selectedSkill.x = Math.max(0, Math.min(this.canvas.clientWidth - 120, newX));
            this.selectedSkill.y = Math.max(0, Math.min(this.canvas.clientHeight - 120, newY));
            
            this.renderSkillTree();
        }
    }

    handleCanvasMouseUp() {
        if (this.isDragging) {
            this.isDragging = false;
            this.canvas.style.cursor = 'grab';
            this.saveSkills();
        }
    }

    selectSkill(skill) {
        this.selectedSkill = skill;
        this.updateSkillInfo(skill);
        
        // 更新选中状态
        document.querySelectorAll('.skill-node').forEach(node => {
            node.classList.remove('selected');
        });
        
        const selectedNode = document.querySelector(`[data-skill-id="${skill.id}"]`);
        if (selectedNode) {
            selectedNode.classList.add('selected');
        }
    }

    updateSkillInfo(skill) {
        const skillInfo = document.getElementById('skillInfo');
        const isLocked = this.isSkillLocked(skill);
        
        let statusText = '';
        let statusClass = '';
        
        if (skill.completed) {
            statusText = '✅ 已完成';
            statusClass = 'status-completed';
        } else if (isLocked) {
            const childSkills = this.skills.filter(s => s.parentId === skill.id);
            if (childSkills.length > 0) {
                const completedChildren = childSkills.filter(child => child.completed).length;
                statusText = `🔒 需要子节点完成 (${completedChildren}/${childSkills.length})`;
            } else {
                statusText = '⏳ 未完成';
            }
            statusClass = 'status-locked';
        } else {
            statusText = '⏳ 未完成';
        }
        
        skillInfo.innerHTML = `
            <h4>${skill.icon} ${skill.name}</h4>
            <p><strong>描述:</strong> ${skill.description || '暂无描述'}</p>
            <p><strong>状态:</strong> 
                <span class="skill-status ${statusClass}">
                    ${statusText}
                </span>
            </p>
            ${skill.parentId ? `<p><strong>父级技能:</strong> ${this.skills.find(s => s.id === skill.parentId)?.name || '未知'}</p>` : ''}
            ${!skill.parentId ? `<p><strong>子技能数量:</strong> ${this.skills.filter(s => s.parentId === skill.id).length}</p>` : ''}
            <div style="margin-top: 10px; display: flex; gap: 5px;">
                <button onclick="skillManager.toggleSkillCompletion('${skill.id}')" 
                        class="btn btn-small ${skill.completed ? 'btn-secondary' : 'btn-primary'}"
                        ${isLocked ? 'disabled' : ''}
                        style="flex: 1;">
                    ${skill.completed ? '标记为未完成' : '标记为完成'}
                </button>
                <button onclick="skillManager.deleteSkill('${skill.id}')" 
                        class="btn btn-small danger" 
                        style="flex: 1;">
                    删除技能
                </button>
            </div>
        `;
    }

    clearSkillInfo() {
        const skillInfo = document.getElementById('skillInfo');
        skillInfo.innerHTML = '<p>点击一个技能查看详情</p>';
        this.selectedSkill = null;
        
        document.querySelectorAll('.skill-node').forEach(node => {
            node.classList.remove('selected');
        });
    }

    updateStatistics() {
        const totalSkills = this.skills.length;
        const completedSkills = this.skills.filter(skill => skill.completed).length;
        const completionRate = totalSkills > 0 ? Math.round((completedSkills / totalSkills) * 100) : 0;

        document.getElementById('totalSkills').textContent = totalSkills;
        document.getElementById('completedSkills').textContent = completedSkills;
        document.getElementById('completionRate').textContent = `${completionRate}%`;
    }

    renderSkillTree() {
        this.canvas.innerHTML = '';
        
        // 绘制连接线
        this.drawConnections();
        
        // 绘制技能节点
        this.skills.forEach(skill => {
            this.createSkillNode(skill);
        });
    }

    drawConnections() {
        this.skills.forEach(skill => {
            if (skill.parentId) {
                const parent = this.skills.find(s => s.id === skill.parentId);
                if (parent) {
                    this.drawConnection(parent, skill);
                }
            }
        });
    }

    drawConnection(parent, child) {
        // 计算节点边缘位置
        const parentRight = parent.x + 120;
        const parentCenterY = parent.y + 60;
        const childLeft = child.x;
        const childCenterY = child.y + 60;
        
        // 优化连线：尽量减少转折
        const horizontalGap = childLeft - parentRight;
        const verticalGap = childCenterY - parentCenterY;
        
        if (Math.abs(verticalGap) < 30) {
            // 如果垂直距离很小，直接画一条直线
            const line = document.createElement('div');
            line.className = 'connection-line';
            line.style.width = `${horizontalGap}px`;
            line.style.left = `${parentRight}px`;
            line.style.top = `${parentCenterY - 2}px`;
            
            if (parent.completed && child.completed) {
                line.classList.add('active');
            }
            
            this.canvas.appendChild(line);
        } else {
            // 否则使用两条线：水平 + 垂直
            const midX = parentRight + horizontalGap / 2;
            
            // 第一条：从父节点右侧向右的水平线
            const line1 = document.createElement('div');
            line1.className = 'connection-line';
            line1.style.width = `${midX - parentRight}px`;
            line1.style.left = `${parentRight}px`;
            line1.style.top = `${parentCenterY - 2}px`;
            
            // 第二条：垂直连接线
            const line2 = document.createElement('div');
            line2.className = 'connection-line';
            line2.style.width = '4px';
            line2.style.height = `${Math.abs(verticalGap)}px`;
            line2.style.left = `${midX - 2}px`;
            line2.style.top = `${Math.min(parentCenterY, childCenterY)}px`;
            
            // 第三条：连接到子节点左侧的水平线
            const line3 = document.createElement('div');
            line3.className = 'connection-line';
            line3.style.width = `${childLeft - midX}px`;
            line3.style.left = `${midX}px`;
            line3.style.top = `${childCenterY - 2}px`;
            
            // 根据完成状态设置激活样式
            const isActive = parent.completed && child.completed;
            if (isActive) {
                line1.classList.add('active');
                line2.classList.add('active');
                line3.classList.add('active');
            }
            
            this.canvas.appendChild(line1);
            this.canvas.appendChild(line2);
            this.canvas.appendChild(line3);
        }
    }

    createSkillNode(skill) {
        const node = document.createElement('div');
        const isLocked = this.isSkillLocked(skill);
        
        node.className = `skill-node ${skill.completed ? 'completed' : ''} ${isLocked ? 'locked' : ''}`;
        node.style.left = `${skill.x}px`;
        node.style.top = `${skill.y}px`;
        node.dataset.skillId = skill.id;
        
        node.innerHTML = `
            <div class="skill-icon">${skill.icon}</div>
            <div class="skill-name">${skill.name}</div>
            <div class="skill-desc">${skill.description || '<span style="color: #999; font-size: 10px;">未填写描述</span>'}</div>
        `;

        // 阻止右键菜单
        node.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        this.canvas.appendChild(node);
    }

    resetView() {
        // 按层级重新排列技能节点 - 水平布局
        const levels = this.buildSkillLevels();
        const levelWidth = 180;
        const nodeSpacing = 150;
        const startX = 50;
        const startY = 50;
        
        levels.forEach((level, levelIndex) => {
            const levelHeight = level.length * nodeSpacing;
            const levelStartY = startY + (this.canvas.clientHeight - levelHeight) / 2;
            
            level.forEach((skill, skillIndex) => {
                skill.x = startX + levelIndex * levelWidth;
                skill.y = levelStartY + skillIndex * nodeSpacing;
            });
        });
        
        this.saveSkills();
        this.renderSkillTree();
    }

    buildSkillLevels() {
        const levels = [];
        const processed = new Set();
        
        // 找到所有根节点
        const rootSkills = this.skills.filter(skill => !skill.parentId);
        levels.push(rootSkills);
        rootSkills.forEach(skill => processed.add(skill.id));
        
        // 按层级构建
        let currentLevel = 0;
        while (true) {
            const nextLevel = [];
            const currentLevelSkills = levels[currentLevel];
            
            currentLevelSkills.forEach(parentSkill => {
                const children = this.skills.filter(skill => 
                    skill.parentId === parentSkill.id && !processed.has(skill.id)
                );
                children.forEach(child => {
                    nextLevel.push(child);
                    processed.add(child.id);
                });
            });
            
            if (nextLevel.length === 0) break;
            
            levels.push(nextLevel);
            currentLevel++;
        }
        
        return levels;
    }

    clearAll() {
        if (confirm('确定要清空所有技能吗？此操作不可撤销。')) {
            this.skills = [];
            this.saveSkills();
            this.renderSkillTree();
            this.updateStatistics();
            this.clearSkillInfo();
        }
    }

    saveSkills() {
        localStorage.setItem('lifeSkillTree', JSON.stringify(this.skills));
    }

    loadSkills() {
        const saved = localStorage.getItem('lifeSkillTree');
        if (saved) {
            this.skills = JSON.parse(saved);
        } else {
            // 初始化示例技能 - 水平布局
            this.skills = [
                {
                    id: '1',
                    name: '编程基础',
                    description: '学习编程的基本概念和语法',
                    parentId: null,
                    icon: '💻',
                    completed: true,
                    x: 50,
                    y: 200
                },
                {
                    id: '2',
                    name: 'Python编程',
                    description: '掌握Python语言的核心特性',
                    parentId: '1',
                    icon: '🐍',
                    completed: true,
                    x: 230,
                    y: 125
                },
                {
                    id: '3',
                    name: 'Web开发',
                    description: '前端和后端Web开发技术',
                    parentId: '1',
                    icon: '🌐',
                    completed: false,
                    x: 230,
                    y: 275
                },
                {
                    id: '4',
                    name: '数据科学',
                    description: '数据分析和机器学习',
                    parentId: '2',
                    icon: '📊',
                    completed: false,
                    x: 410,
                    y: 125
                }
            ];
            this.saveSkills();
        }
    }

    exportData() {
        const dataStr = JSON.stringify(this.skills, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'life-skill-tree.json';
        link.click();
        URL.revokeObjectURL(url);
    }

    importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedSkills = JSON.parse(e.target.result);
                if (Array.isArray(importedSkills)) {
                    this.skills = importedSkills;
                    this.saveSkills();
                    this.renderSkillTree();
                    this.updateStatistics();
                    this.clearSkillInfo();
                    alert('数据导入成功！');
                } else {
                    alert('数据格式错误！');
                }
            } catch (error) {
                alert('导入失败：' + error.message);
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    }
}

// 添加CSS动画
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .unlock-notification {
        animation: slideIn 0.5s ease-out;
    }
`;
document.head.appendChild(style);

// 初始化应用
let skillManager;
document.addEventListener('DOMContentLoaded', () => {
    skillManager = new SkillTreeManager();
});