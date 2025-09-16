// ゲームの基本設定
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// ゲーム状態
const game = {
    gravity: 0.5,
    friction: 0.8,
    keys: {},
    time: 0,
    particles: [],
    score: 0,
    items: [],
    enemies: []
};

// パーティクルクラス
class Particle {
    constructor(x, y, color, velocityX, velocityY, life) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.velocityX = velocityX;
        this.velocityY = velocityY;
        this.life = life;
        this.maxLife = life;
        this.size = Math.random() * 3 + 1;
    }

    update() {
        this.x += this.velocityX;
        this.y += this.velocityY;
        this.velocityY += 0.1; // 重力
        this.life--;
    }

    draw() {
        const alpha = this.life / this.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    isDead() {
        return this.life <= 0;
    }
}

// アイテムクラス
class Item {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'bone', 'treat', 'ball'
        this.width = 20;
        this.height = 20;
        this.collected = false;
        this.animFrame = 0;
        this.floatOffset = Math.random() * Math.PI * 2;
    }

    update() {
        this.animFrame += 0.1;
        this.y += Math.sin(this.animFrame + this.floatOffset) * 0.5;
        
        // プレイヤーとの衝突判定
        if (!this.collected && 
            player.x < this.x + this.width &&
            player.x + player.width > this.x &&
            player.y < this.y + this.height &&
            player.y + player.height > this.y) {
            this.collect();
        }
    }

    collect() {
        this.collected = true;
        game.score += this.type === 'bone' ? 100 : this.type === 'treat' ? 50 : 75;
        
        // 収集エフェクト
        for (let i = 0; i < 10; i++) {
            const particle = new Particle(
                this.x + this.width/2,
                this.y + this.height/2,
                this.type === 'bone' ? '#FFFFFF' : this.type === 'treat' ? '#FFD700' : '#FF69B4',
                (Math.random() - 0.5) * 6,
                Math.random() * -4 - 2,
                40
            );
            game.particles.push(particle);
        }
    }

    draw() {
        if (this.collected) return;
        
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.rotate(Math.sin(this.animFrame) * 0.1);
        
        if (this.type === 'bone') {
            this.drawBone();
        } else if (this.type === 'treat') {
            this.drawTreat();
        } else if (this.type === 'ball') {
            this.drawBall();
        }
        
        ctx.restore();
    }

    drawBone() {
        // 骨の描画
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#DDDDDD';
        ctx.lineWidth = 1;
        
        // 骨の形
        ctx.beginPath();
        ctx.arc(-8, -3, 3, 0, Math.PI * 2);
        ctx.arc(-8, 3, 3, 0, Math.PI * 2);
        ctx.arc(8, -3, 3, 0, Math.PI * 2);
        ctx.arc(8, 3, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        ctx.fillRect(-6, -2, 12, 4);
        ctx.strokeRect(-6, -2, 12, 4);
    }

    drawTreat() {
        // おやつの描画
        ctx.fillStyle = '#D2691E';
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 1;
        
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // ハイライト
        ctx.fillStyle = '#F4A460';
        ctx.beginPath();
        ctx.arc(-2, -2, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    drawBall() {
        // ボールの描画
        ctx.fillStyle = '#FF69B4';
        ctx.strokeStyle = '#FF1493';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // ボールの模様
        ctx.strokeStyle = '#FF1493';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 5, Math.PI, Math.PI * 2);
        ctx.stroke();
    }
}

// プレイヤークラス
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 48;
        this.height = 48;
        this.velocityX = 0;
        this.velocityY = 0;
        this.speed = 6;
        this.jumpPower = 15;
        this.onGround = false;
        this.color = '#FF6B6B';
        this.animFrame = 0;
        this.animSpeed = 0.2;
        this.direction = 1; // 1 = 右, -1 = 左
        this.isMoving = false;
        this.jumpParticleTimer = 0;
    }

    update() {
        this.isMoving = false;
        
        // 左右の移動
        if (game.keys['ArrowLeft'] || game.keys['a']) {
            this.velocityX = -this.speed;
            this.direction = -1;
            this.isMoving = true;
        } else if (game.keys['ArrowRight'] || game.keys['d']) {
            this.velocityX = this.speed;
            this.direction = 1;
            this.isMoving = true;
        } else {
            this.velocityX *= game.friction;
        }

        // ジャンプ
        if ((game.keys[' '] || game.keys['ArrowUp'] || game.keys['w']) && this.onGround) {
            this.velocityY = -this.jumpPower;
            this.onGround = false;
            this.createJumpParticles();
        }

        // アニメーション更新
        if (this.isMoving && this.onGround) {
            this.animFrame += this.animSpeed;
        }

        // 移動パーティクル
        if (this.isMoving && this.onGround && Math.random() < 0.3) {
            this.createRunParticles();
        }

        // 重力を適用
        this.velocityY += game.gravity;

        // 位置を更新
        this.x += this.velocityX;
        this.y += this.velocityY;

        // 地面との衝突判定
        this.checkGroundCollision();
        
        // プラットフォームとの衝突判定
        this.checkPlatformCollision();

        // 画面端での制限
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;
    }

    createJumpParticles() {
        for (let i = 0; i < 8; i++) {
            const particle = new Particle(
                this.x + this.width / 2 + (Math.random() - 0.5) * this.width,
                this.y + this.height,
                '#FFD700',
                (Math.random() - 0.5) * 4,
                Math.random() * -2 - 1,
                30
            );
            game.particles.push(particle);
        }
    }

    createRunParticles() {
        const particle = new Particle(
            this.x + this.width / 2,
            this.y + this.height,
            '#8B4513',
            (Math.random() - 0.5) * 2,
            Math.random() * -1,
            20
        );
        game.particles.push(particle);
    }

    checkGroundCollision() {
        if (this.y + this.height >= canvas.height - 75) {
            this.y = canvas.height - 75 - this.height;
            this.velocityY = 0;
            this.onGround = true;
        }
    }

    checkPlatformCollision() {
        platforms.forEach(platform => {
            if (this.x < platform.x + platform.width &&
                this.x + this.width > platform.x &&
                this.y < platform.y + platform.height &&
                this.y + this.height > platform.y) {
                
                // 上からの衝突（プラットフォームの上に着地）
                if (this.velocityY > 0 && this.y < platform.y) {
                    this.y = platform.y - this.height;
                    this.velocityY = 0;
                    this.onGround = true;
                }
            }
        });
    }

    draw() {
        ctx.save();
        
        // 影を描画
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(this.x + this.width/2, this.y + this.height + 5, this.width/2, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // プレイヤーの向きに応じて反転
        if (this.direction === -1) {
            ctx.scale(-1, 1);
            ctx.translate(-this.x * 2 - this.width, 0);
        }
        
        this.drawPoodle();
        
        ctx.restore();
    }

    drawPoodle() {
        const bounceOffset = this.onGround ? 0 : Math.sin(this.animFrame * 2) * 1.5;
        
        // 体（ふわふわの質感 - より大きく詳細に）
        const bodyGradient = ctx.createRadialGradient(
            this.x + this.width/2, this.y + this.height/2 + 4, 0,
            this.x + this.width/2, this.y + this.height/2 + 4, this.width/2
        );
        bodyGradient.addColorStop(0, '#5A4A3A');
        bodyGradient.addColorStop(0.3, '#4A3728');
        bodyGradient.addColorStop(0.6, '#3A2A1F');
        bodyGradient.addColorStop(0.9, '#2A1F17');
        bodyGradient.addColorStop(1, '#1A1410');
        
        ctx.fillStyle = bodyGradient;
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2 + 4 + bounceOffset);
        ctx.scale(1, 1.3);
        ctx.beginPath();
        ctx.arc(0, 0, this.width/2 - 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        
        // 体のカール模様（より詳細）
        this.drawDetailedCurlyTexture(this.x + this.width/2, this.y + this.height/2 + 4 + bounceOffset, this.width/2 - 3);
        
        // 頭（大きなふわふわのカーリーヘア）
        const headGradient = ctx.createRadialGradient(
            this.x + this.width/2, this.y + 12, 0,
            this.x + this.width/2, this.y + 12, 20
        );
        headGradient.addColorStop(0, '#6A5A4A');
        headGradient.addColorStop(0.2, '#5A4A3A');
        headGradient.addColorStop(0.5, '#4A3728');
        headGradient.addColorStop(0.8, '#3A2A1F');
        headGradient.addColorStop(1, '#2A1F17');
        
        ctx.fillStyle = headGradient;
        ctx.beginPath();
        ctx.arc(this.x + this.width/2, this.y + 12 + bounceOffset, 20, 0, Math.PI * 2);
        ctx.fill();
        
        // 頭のカール模様（より詳細）
        this.drawDetailedCurlyTexture(this.x + this.width/2, this.y + 12 + bounceOffset, 20);
        
        // 耳（垂れ下がったカーリーな耳 - より大きく）
        ctx.fillStyle = '#3A2A1F';
        ctx.strokeStyle = '#2A1F17';
        ctx.lineWidth = 1;
        
        // 左耳
        ctx.save();
        ctx.translate(this.x + 8, this.y + 18 + bounceOffset);
        ctx.rotate(-0.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 耳のカール
        this.drawDetailedSmallCurls(0, 0, 6);
        ctx.restore();
        
        // 右耳
        ctx.save();
        ctx.translate(this.x + 40, this.y + 18 + bounceOffset);
        ctx.rotate(0.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, 6, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // 耳のカール
        this.drawDetailedSmallCurls(0, 0, 6);
        ctx.restore();
        
        // 顔の部分（茶色のマズル - より大きく詳細）
        const muzzleGradient = ctx.createRadialGradient(
            this.x + this.width/2, this.y + 18, 0,
            this.x + this.width/2, this.y + 18, 12
        );
        muzzleGradient.addColorStop(0, '#A0845A');
        muzzleGradient.addColorStop(0.4, '#8B6F47');
        muzzleGradient.addColorStop(0.7, '#6B4F37');
        muzzleGradient.addColorStop(1, '#4B3F27');
        
        ctx.fillStyle = muzzleGradient;
        ctx.strokeStyle = '#4B3F27';
        ctx.lineWidth = 1;
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + 18 + bounceOffset);
        ctx.scale(1, 0.8);
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        
        // 目（大きくて優しい茶色の目 - より詳細）
        const eyeOffset = Math.sin(this.animFrame) * 0.3;
        
        // 目の白い部分
        ctx.fillStyle = 'white';
        ctx.strokeStyle = '#DDD';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.ellipse(this.x + 15, this.y + 12 + eyeOffset + bounceOffset, 5, 6, 0, 0, Math.PI * 2);
        ctx.ellipse(this.x + 33, this.y + 12 + eyeOffset + bounceOffset, 5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // 瞳（茶色 - より大きく）
        ctx.fillStyle = '#3D2914';
        ctx.beginPath();
        ctx.arc(this.x + 15, this.y + 12 + eyeOffset + bounceOffset, 4, 0, Math.PI * 2);
        ctx.arc(this.x + 33, this.y + 12 + eyeOffset + bounceOffset, 4, 0, Math.PI * 2);
        ctx.fill();
        
        // 瞳孔
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(this.x + 15, this.y + 12 + eyeOffset + bounceOffset, 2.2, 0, Math.PI * 2);
        ctx.arc(this.x + 33, this.y + 12 + eyeOffset + bounceOffset, 2.2, 0, Math.PI * 2);
        ctx.fill();
        
        // 目のハイライト（より大きく）
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(this.x + 13, this.y + 10 + eyeOffset + bounceOffset, 1.8, 0, Math.PI * 2);
        ctx.arc(this.x + 31, this.y + 10 + eyeOffset + bounceOffset, 1.8, 0, Math.PI * 2);
        ctx.fill();
        
        // 小さなハイライト
        ctx.beginPath();
        ctx.arc(this.x + 16, this.y + 13 + eyeOffset + bounceOffset, 0.8, 0, Math.PI * 2);
        ctx.arc(this.x + 34, this.y + 13 + eyeOffset + bounceOffset, 0.8, 0, Math.PI * 2);
        ctx.fill();
        
        // まつ毛
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.x + 12, this.y + 8 + eyeOffset + bounceOffset);
        ctx.lineTo(this.x + 11, this.y + 6 + eyeOffset + bounceOffset);
        ctx.moveTo(this.x + 18, this.y + 8 + eyeOffset + bounceOffset);
        ctx.lineTo(this.x + 19, this.y + 6 + eyeOffset + bounceOffset);
        ctx.moveTo(this.x + 30, this.y + 8 + eyeOffset + bounceOffset);
        ctx.lineTo(this.x + 29, this.y + 6 + eyeOffset + bounceOffset);
        ctx.moveTo(this.x + 36, this.y + 8 + eyeOffset + bounceOffset);
        ctx.lineTo(this.x + 37, this.y + 6 + eyeOffset + bounceOffset);
        ctx.stroke();
        
        // 鼻（黒くて光沢のある - より大きく）
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.ellipse(this.x + this.width/2, this.y + 18 + bounceOffset, 3, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // 鼻のハイライト
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(this.x + this.width/2 - 1, this.y + 17 + bounceOffset, 1, 0, Math.PI * 2);
        ctx.fill();
        
        // 鼻の穴
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(this.x + this.width/2 - 0.5, this.y + 18.5 + bounceOffset, 0.3, 0, Math.PI * 2);
        ctx.arc(this.x + this.width/2 + 0.5, this.y + 18.5 + bounceOffset, 0.3, 0, Math.PI * 2);
        ctx.fill();
        
        // 舌（ピンクの舌 - より大きく）
        ctx.fillStyle = '#FF6B9D';
        ctx.strokeStyle = '#FF4081';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.ellipse(this.x + this.width/2, this.y + 24 + bounceOffset, 4, 5, 0, 0, Math.PI);
        ctx.fill();
        ctx.stroke();
        
        // 舌のハイライト
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.ellipse(this.x + this.width/2 - 1, this.y + 22 + bounceOffset, 1.5, 2, 0, 0, Math.PI);
        ctx.fill();
        
        // 舌の中央線
        ctx.strokeStyle = '#FF4081';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(this.x + this.width/2, this.y + 20 + bounceOffset);
        ctx.lineTo(this.x + this.width/2, this.y + 26 + bounceOffset);
        ctx.stroke();
        
        // 足（ふわふわの足 - より大きく）
        ctx.fillStyle = '#3A2A1F';
        ctx.strokeStyle = '#2A1F17';
        ctx.lineWidth = 1;
        
        if (this.isMoving && this.onGround) {
            const legOffset = Math.sin(this.animFrame * 4) * 2;
            
            ctx.beginPath();
            ctx.arc(this.x + 12, this.y + this.height + 2 + Math.abs(legOffset), 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            this.drawDetailedSmallCurls(this.x + 12, this.y + this.height + 2 + Math.abs(legOffset), 5);
            
            ctx.beginPath();
            ctx.arc(this.x + 36, this.y + this.height + 2 + Math.abs(-legOffset), 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            this.drawDetailedSmallCurls(this.x + 36, this.y + this.height + 2 + Math.abs(-legOffset), 5);
        } else {
            ctx.beginPath();
            ctx.arc(this.x + 12, this.y + this.height + 2, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            this.drawDetailedSmallCurls(this.x + 12, this.y + this.height + 2, 5);
            
            ctx.beginPath();
            ctx.arc(this.x + 36, this.y + this.height + 2, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            this.drawDetailedSmallCurls(this.x + 36, this.y + this.height + 2, 5);
        }
        
        // 尻尾（ふわふわで上向き - より大きく）
        const tailX = this.direction === 1 ? this.x - 4 : this.x + this.width + 4;
        const tailWag = Math.sin(this.animFrame * 6) * 0.3;
        ctx.fillStyle = '#3A2A1F';
        ctx.strokeStyle = '#2A1F17';
        ctx.lineWidth = 1;
        
        ctx.save();
        ctx.translate(tailX, this.y + this.height/2 + bounceOffset);
        ctx.rotate(tailWag - 0.4);
        ctx.beginPath();
        ctx.ellipse(0, -6, 5, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        this.drawDetailedSmallCurls(0, -6, 4);
        ctx.restore();
        
        // 緑の首輪（より大きく）
        this.drawDetailedCollar(this.x + this.width/2, this.y + this.height/2 + 8 + bounceOffset);
    }
    
    drawDetailedCurlyTexture(centerX, centerY, radius) {
        ctx.strokeStyle = '#6A5A4A';
        ctx.lineWidth = 1.2;
        ctx.fillStyle = '#6A5A4A';
        
        const numCurls = Math.floor(radius / 2.5);
        for (let i = 0; i < numCurls; i++) {
            const angle = (Math.PI * 2 * i) / numCurls + this.animFrame * 0.03;
            const distance = (radius * 0.7) * Math.random();
            const x = centerX + Math.cos(angle) * distance;
            const y = centerY + Math.sin(angle) * distance;
            
            // メインのカール
            ctx.beginPath();
            ctx.arc(x, y, 2, 0, Math.PI * 2);
            ctx.fill();
            
            // カールの輪郭
            ctx.strokeStyle = '#5A4A3A';
            ctx.beginPath();
            ctx.arc(x, y, 2.5, 0, Math.PI * 2);
            ctx.stroke();
            
            // 小さなカール
            ctx.fillStyle = '#4A3728';
            ctx.beginPath();
            ctx.arc(x + 1.5, y + 1.5, 1, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 追加の質感
        ctx.fillStyle = '#7A6A5A';
        for (let i = 0; i < numCurls / 2; i++) {
            const angle = (Math.PI * 2 * i) / (numCurls / 2) + this.animFrame * 0.02;
            const distance = radius * 0.4;
            const x = centerX + Math.cos(angle) * distance;
            const y = centerY + Math.sin(angle) * distance;
            
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    drawDetailedSmallCurls(centerX, centerY, radius) {
        ctx.strokeStyle = '#5A4A3A';
        ctx.lineWidth = 1;
        ctx.fillStyle = '#4A3728';
        
        for (let i = 0; i < 5; i++) {
            const angle = (Math.PI * 2 * i) / 5;
            const x = centerX + Math.cos(angle) * (radius * 0.6);
            const y = centerY + Math.sin(angle) * (radius * 0.6);
            
            ctx.beginPath();
            ctx.arc(x, y, 1.2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(x, y, 1.5, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
    drawDetailedCollar(centerX, centerY) {
        // 首輪の影
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(centerX - 18, centerY + 2, 36, 6);
        
        // 首輪本体（緑色 - より大きく）
        const collarGradient = ctx.createLinearGradient(centerX - 18, centerY, centerX + 18, centerY);
        collarGradient.addColorStop(0, '#1B5E20');
        collarGradient.addColorStop(0.2, '#2E7D32');
        collarGradient.addColorStop(0.5, '#4CAF50');
        collarGradient.addColorStop(0.8, '#2E7D32');
        collarGradient.addColorStop(1, '#1B5E20');
        
        ctx.fillStyle = collarGradient;
        ctx.strokeStyle = '#1B5E20';
        ctx.lineWidth = 1;
        ctx.fillRect(centerX - 18, centerY, 36, 6);
        ctx.strokeRect(centerX - 18, centerY, 36, 6);
        
        // 首輪のハイライト
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillRect(centerX - 18, centerY, 36, 2);
        
        // 首輪の質感（ステッチ）
        ctx.strokeStyle = '#1B5E20';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(centerX - 16, centerY + 1);
        ctx.lineTo(centerX + 16, centerY + 1);
        ctx.moveTo(centerX - 16, centerY + 5);
        ctx.lineTo(centerX + 16, centerY + 5);
        ctx.stroke();
        
        // バックル（金色 - より大きく詳細）
        const buckleGradient = ctx.createLinearGradient(centerX + 10, centerY - 2, centerX + 16, centerY + 8);
        buckleGradient.addColorStop(0, '#FFD700');
        buckleGradient.addColorStop(0.5, '#FFA500');
        buckleGradient.addColorStop(1, '#FF8C00');
        
        ctx.fillStyle = buckleGradient;
        ctx.strokeStyle = '#FF6347';
        ctx.lineWidth = 1;
        ctx.fillRect(centerX + 10, centerY - 2, 6, 10);
        ctx.strokeRect(centerX + 10, centerY - 2, 6, 10);
        
        // バックルの穴
        ctx.fillStyle = '#2E7D32';
        ctx.fillRect(centerX + 11.5, centerY + 1, 3, 4);
        
        // バックルのハイライト
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fillRect(centerX + 10, centerY - 2, 6, 2);
        
        // 首輪のタグ（小さな円形）
        ctx.fillStyle = '#C0C0C0';
        ctx.strokeStyle = '#808080';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(centerX - 8, centerY + 3, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // タグのハイライト
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(centerX - 8.5, centerY + 2.5, 0.5, 0, Math.PI * 2);
        ctx.fill();
    }
    

    

    
    drawRoundedRect(x, y, width, height, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + width - radius, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
        ctx.lineTo(x + width, y + height - radius);
        ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        ctx.lineTo(x + radius, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fill();
    }
}

// プラットフォームクラス
class Platform {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.color = '#8B4513';
    }

    draw() {
        // 影を描画
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(this.x + 3, this.y + 3, this.width, this.height);
        
        // プラットフォームのグラデーション
        const gradient = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
        gradient.addColorStop(0, '#CD853F');
        gradient.addColorStop(0.3, '#8B4513');
        gradient.addColorStop(1, '#654321');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // 上面のハイライト
        ctx.fillStyle = '#DEB887';
        ctx.fillRect(this.x, this.y, this.width, 3);
        
        // テクスチャ効果
        ctx.fillStyle = 'rgba(139, 69, 19, 0.3)';
        for (let i = 0; i < this.width; i += 8) {
            for (let j = 0; j < this.height; j += 8) {
                if ((i + j) % 16 === 0) {
                    ctx.fillRect(this.x + i, this.y + j, 4, 4);
                }
            }
        }
        
        // 縁の装飾
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 1;
        ctx.strokeRect(this.x, this.y, this.width, this.height);
        
        // 草の装飾
        ctx.strokeStyle = '#228B22';
        ctx.lineWidth = 2;
        for (let i = 0; i < this.width; i += 12) {
            ctx.beginPath();
            ctx.moveTo(this.x + i + 2, this.y);
            ctx.lineTo(this.x + i + 4, this.y - 4);
            ctx.moveTo(this.x + i + 6, this.y);
            ctx.lineTo(this.x + i + 8, this.y - 3);
            ctx.stroke();
        }
    }
}

// ゲームオブジェクトの初期化
const player = new Player(50, 450);
const platforms = [
    new Platform(200, 480, 120, 25),
    new Platform(450, 420, 120, 25),
    new Platform(750, 360, 120, 25),
    new Platform(350, 300, 100, 25),
    new Platform(650, 240, 150, 25),
    new Platform(200, 180, 120, 25),
    new Platform(900, 300, 100, 25),
    new Platform(100, 270, 80, 25),
    new Platform(850, 180, 120, 25),
    new Platform(500, 120, 100, 25),
    new Platform(1000, 420, 120, 25),
    new Platform(50, 360, 100, 25)
];

// アイテムを初期化
function initializeItems() {
    game.items = [
        new Item(250, 460, 'bone'),
        new Item(500, 400, 'treat'),
        new Item(800, 340, 'ball'),
        new Item(400, 280, 'bone'),
        new Item(700, 220, 'treat'),
        new Item(250, 160, 'ball'),
        new Item(950, 280, 'bone'),
        new Item(150, 250, 'treat'),
        new Item(900, 160, 'ball'),
        new Item(550, 100, 'treat'),
        new Item(1050, 400, 'bone'),
        new Item(100, 340, 'ball'),
        new Item(750, 120, 'treat'),
        new Item(450, 200, 'bone'),
        new Item(1100, 300, 'ball')
    ];
}

initializeItems();

// キーボードイベント
document.addEventListener('keydown', (e) => {
    game.keys[e.key] = true;
});

document.addEventListener('keyup', (e) => {
    game.keys[e.key] = false;
});

// タッチ操作の初期化
function initializeTouchControls() {
    // DOMが完全に読み込まれるまで待つ
    setTimeout(() => {
        const leftBtn = document.getElementById('leftBtn');
        const rightBtn = document.getElementById('rightBtn');
        const jumpBtn = document.getElementById('jumpBtn');
        
        console.log('Touch controls initializing...', { leftBtn, rightBtn, jumpBtn });
        
        if (!leftBtn || !rightBtn || !jumpBtn) {
            console.error('Touch buttons not found!');
            return;
        }
        
        // 左ボタンのイベント
        function handleLeftStart(e) {
            e.preventDefault();
            e.stopPropagation();
            game.keys['ArrowLeft'] = true;
            game.keys['a'] = true;
            leftBtn.classList.add('pressed');
            console.log('Left button pressed');
        }
        
        function handleLeftEnd(e) {
            e.preventDefault();
            e.stopPropagation();
            game.keys['ArrowLeft'] = false;
            game.keys['a'] = false;
            leftBtn.classList.remove('pressed');
            console.log('Left button released');
        }
        
        // 右ボタンのイベント
        function handleRightStart(e) {
            e.preventDefault();
            e.stopPropagation();
            game.keys['ArrowRight'] = true;
            game.keys['d'] = true;
            rightBtn.classList.add('pressed');
            console.log('Right button pressed');
        }
        
        function handleRightEnd(e) {
            e.preventDefault();
            e.stopPropagation();
            game.keys['ArrowRight'] = false;
            game.keys['d'] = false;
            rightBtn.classList.remove('pressed');
            console.log('Right button released');
        }
        
        // ジャンプボタンのイベント
        function handleJumpStart(e) {
            e.preventDefault();
            e.stopPropagation();
            game.keys[' '] = true;
            game.keys['ArrowUp'] = true;
            game.keys['w'] = true;
            jumpBtn.classList.add('pressed');
            console.log('Jump button pressed');
        }
        
        function handleJumpEnd(e) {
            e.preventDefault();
            e.stopPropagation();
            game.keys[' '] = false;
            game.keys['ArrowUp'] = false;
            game.keys['w'] = false;
            jumpBtn.classList.remove('pressed');
            console.log('Jump button released');
        }
        
        // タッチイベント
        leftBtn.addEventListener('touchstart', handleLeftStart, { passive: false });
        leftBtn.addEventListener('touchend', handleLeftEnd, { passive: false });
        leftBtn.addEventListener('touchcancel', handleLeftEnd, { passive: false });
        
        rightBtn.addEventListener('touchstart', handleRightStart, { passive: false });
        rightBtn.addEventListener('touchend', handleRightEnd, { passive: false });
        rightBtn.addEventListener('touchcancel', handleRightEnd, { passive: false });
        
        jumpBtn.addEventListener('touchstart', handleJumpStart, { passive: false });
        jumpBtn.addEventListener('touchend', handleJumpEnd, { passive: false });
        jumpBtn.addEventListener('touchcancel', handleJumpEnd, { passive: false });
        
        // マウスイベント（デスクトップ用）
        leftBtn.addEventListener('mousedown', handleLeftStart);
        leftBtn.addEventListener('mouseup', handleLeftEnd);
        leftBtn.addEventListener('mouseleave', handleLeftEnd);
        
        rightBtn.addEventListener('mousedown', handleRightStart);
        rightBtn.addEventListener('mouseup', handleRightEnd);
        rightBtn.addEventListener('mouseleave', handleRightEnd);
        
        jumpBtn.addEventListener('mousedown', handleJumpStart);
        jumpBtn.addEventListener('mouseup', handleJumpEnd);
        jumpBtn.addEventListener('mouseleave', handleJumpEnd);
        
        // ポインターイベント（より広範囲のデバイス対応）
        if ('PointerEvent' in window) {
            leftBtn.addEventListener('pointerdown', handleLeftStart);
            leftBtn.addEventListener('pointerup', handleLeftEnd);
            leftBtn.addEventListener('pointercancel', handleLeftEnd);
            
            rightBtn.addEventListener('pointerdown', handleRightStart);
            rightBtn.addEventListener('pointerup', handleRightEnd);
            rightBtn.addEventListener('pointercancel', handleRightEnd);
            
            jumpBtn.addEventListener('pointerdown', handleJumpStart);
            jumpBtn.addEventListener('pointerup', handleJumpEnd);
            jumpBtn.addEventListener('pointercancel', handleJumpEnd);
        }
        
        console.log('Touch controls initialized successfully!');
    }, 100);
}

// レスポンシブキャンバスの初期化
function initializeResponsiveCanvas() {
    const canvas = document.getElementById('gameCanvas');
    const container = document.querySelector('.canvas-container');
    
    function resizeCanvas() {
        const containerRect = container.getBoundingClientRect();
        const containerWidth = containerRect.width - 20; // padding考慮
        const containerHeight = containerRect.height - 20;
        
        // アスペクト比を維持
        const aspectRatio = 1200 / 600;
        let newWidth = containerWidth;
        let newHeight = containerWidth / aspectRatio;
        
        if (newHeight > containerHeight) {
            newHeight = containerHeight;
            newWidth = containerHeight * aspectRatio;
        }
        
        canvas.style.width = newWidth + 'px';
        canvas.style.height = newHeight + 'px';
    }
    
    // 初期サイズ設定
    resizeCanvas();
    
    // リサイズイベント
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('orientationchange', () => {
        setTimeout(resizeCanvas, 100);
    });
}

// 背景を描画
function drawBackground() {
    // 空のグラデーション（時間による変化）
    const timeOffset = Math.sin(game.time * 0.001) * 0.1;
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, `hsl(200, 70%, ${65 + timeOffset * 10}%)`);
    gradient.addColorStop(0.7, `hsl(180, 60%, ${75 + timeOffset * 5}%)`);
    gradient.addColorStop(1, `hsl(120, 50%, ${70 + timeOffset * 8}%)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 遠景の山々
    drawMountains();
    
    // 雲を描画
    drawClouds();
    
    // 地面を描画
    drawGround();
}

function drawMountains() {
    // 遠景の山
    ctx.fillStyle = 'rgba(100, 149, 237, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 150);
    ctx.lineTo(300, canvas.height - 220);
    ctx.lineTo(600, canvas.height - 180);
    ctx.lineTo(900, canvas.height - 260);
    ctx.lineTo(1200, canvas.height - 200);
    ctx.lineTo(canvas.width, canvas.height - 150);
    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(0, canvas.height);
    ctx.closePath();
    ctx.fill();
    
    // 中景の山
    ctx.fillStyle = 'rgba(60, 179, 113, 0.4)';
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 120);
    ctx.lineTo(250, canvas.height - 150);
    ctx.lineTo(500, canvas.height - 135);
    ctx.lineTo(750, canvas.height - 165);
    ctx.lineTo(1000, canvas.height - 125);
    ctx.lineTo(canvas.width, canvas.height - 120);
    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(0, canvas.height);
    ctx.closePath();
    ctx.fill();
}

function drawGround() {
    // 地面のグラデーション
    const groundGradient = ctx.createLinearGradient(0, canvas.height - 75, 0, canvas.height);
    groundGradient.addColorStop(0, '#32CD32');
    groundGradient.addColorStop(0.3, '#228B22');
    groundGradient.addColorStop(1, '#006400');
    ctx.fillStyle = groundGradient;
    ctx.fillRect(0, canvas.height - 75, canvas.width, 75);
    
    // 草のテクスチャ
    ctx.strokeStyle = '#90EE90';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvas.width; i += 12) {
        const height = Math.random() * 8 + 3;
        ctx.beginPath();
        ctx.moveTo(i, canvas.height - 75);
        ctx.lineTo(i + 1, canvas.height - 75 - height);
        ctx.lineTo(i + 2, canvas.height - 75);
        ctx.stroke();
    }
    
    // 地面の影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fillRect(0, canvas.height - 75, canvas.width, 8);
}

function drawClouds() {
    const cloudOffset = (game.time * 0.02) % (canvas.width + 200);
    
    // 雲1
    drawCloud(100 - cloudOffset * 0.3, 50, 1);
    drawCloud(300 - cloudOffset * 0.5, 80, 0.8);
    drawCloud(600 - cloudOffset * 0.4, 60, 1.2);
    drawCloud(800 - cloudOffset * 0.3, 40, 0.9);
}

function drawCloud(x, y, scale) {
    ctx.save();
    
    // 雲の影
    ctx.fillStyle = 'rgba(200, 200, 200, 0.3)';
    ctx.beginPath();
    ctx.arc(x + 2, y + 2, 20 * scale, 0, Math.PI * 2);
    ctx.arc(x + 27, y + 2, 25 * scale, 0, Math.PI * 2);
    ctx.arc(x + 52, y + 2, 20 * scale, 0, Math.PI * 2);
    ctx.arc(x + 27, y - 13, 15 * scale, 0, Math.PI * 2);
    ctx.fill();
    
    // 雲本体のグラデーション
    const cloudGradient = ctx.createRadialGradient(x + 25, y - 5, 0, x + 25, y - 5, 40 * scale);
    cloudGradient.addColorStop(0, 'white');
    cloudGradient.addColorStop(1, '#F0F8FF');
    ctx.fillStyle = cloudGradient;
    
    ctx.beginPath();
    ctx.arc(x, y, 20 * scale, 0, Math.PI * 2);
    ctx.arc(x + 25, y, 25 * scale, 0, Math.PI * 2);
    ctx.arc(x + 50, y, 20 * scale, 0, Math.PI * 2);
    ctx.arc(x + 25, y - 15, 15 * scale, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

// ゲームループ
function gameLoop() {
    game.time++;
    
    // 画面をクリア
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 背景を描画
    drawBackground();
    
    // プラットフォームを描画
    platforms.forEach(platform => platform.draw());
    
    // アイテムを更新・描画
    game.items.forEach(item => {
        item.update();
        item.draw();
    });
    
    // プレイヤーを更新・描画
    player.update();
    player.draw();
    
    // パーティクルを更新・描画
    updateParticles();
    
    // UIを描画
    drawUI();
    
    // 次のフレームを要求
    requestAnimationFrame(gameLoop);
}

function drawUI() {
    // レスポンシブなフォントサイズ
    const scale = Math.min(canvas.width / 1200, canvas.height / 600);
    const baseFont = Math.max(12, 16 * scale);
    
    // スコア表示
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(10, 10, 150 * scale, 40 * scale);
    
    ctx.fillStyle = 'white';
    ctx.font = `bold ${baseFont}px Arial`;
    ctx.fillText(`スコア: ${game.score}`, 20, 30 * scale);
    
    // 残りアイテム数
    const remainingItems = game.items.filter(item => !item.collected).length;
    ctx.fillText(`アイテム: ${remainingItems}`, 20, 45 * scale);
    
    // ゲームクリア判定
    if (remainingItems === 0) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#FFD700';
        ctx.font = `bold ${Math.max(24, 48 * scale)}px Arial`;
        ctx.textAlign = 'center';
        ctx.fillText('🎉 PEG、ゲームクリア！ 🎉', canvas.width/2, canvas.height/2 - 30 * scale);
        
        ctx.fillStyle = 'white';
        ctx.font = `bold ${Math.max(16, 32 * scale)}px Arial`;
        ctx.fillText(`最終スコア: ${game.score}`, canvas.width/2, canvas.height/2 + 20 * scale);
        
        ctx.font = `${Math.max(12, 20 * scale)}px Arial`;
        ctx.fillText('画面をタップしてリスタート', canvas.width/2, canvas.height/2 + 60 * scale);
        ctx.textAlign = 'left';
    }
}

function updateParticles() {
    for (let i = game.particles.length - 1; i >= 0; i--) {
        const particle = game.particles[i];
        particle.update();
        particle.draw();
        
        if (particle.isDead()) {
            game.particles.splice(i, 1);
        }
    }
}

// リスタート機能
function restartGame() {
    game.score = 0;
    game.particles = [];
    player.x = 50;
    player.y = 450;
    player.velocityX = 0;
    player.velocityY = 0;
    player.onGround = false;
    initializeItems();
}

// タップでリスタート
canvas.addEventListener('touchstart', (e) => {
    const remainingItems = game.items.filter(item => !item.collected).length;
    if (remainingItems === 0) {
        e.preventDefault();
        restartGame();
    }
});

canvas.addEventListener('click', (e) => {
    const remainingItems = game.items.filter(item => !item.collected).length;
    if (remainingItems === 0) {
        restartGame();
    }
});

// 初期化とゲーム開始
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing game...');
    initializeResponsiveCanvas();
    initializeTouchControls();
    gameLoop();
});

// 追加の初期化（念のため）
window.addEventListener('load', () => {
    console.log('Window loaded, re-initializing touch controls...');
    initializeTouchControls();
});