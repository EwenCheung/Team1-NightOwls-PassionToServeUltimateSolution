<template>
    <span ref="elementRef" :class="className" />
</template>

<script>
import { defineComponent } from 'vue';
export default defineComponent({
    name: 'CountingUp',
    props: {
        to: {type: Number,required: true},
        from: {type: Number,default: 0},
        direction: {type: String,default: 'up'},
        delay: {type: Number, default: 0},
        duration: {type: Number,default: 2},
        className: {type: String,default: ''},
        startWhen: {type: Boolean,default: true},
        separator: {type: String,default: ''},
        onStart: {type: Function,default: undefined},
        onEnd: {type: Function,default: undefined}
    },
    data() {
        return {
        currentValue: this.direction === 'down' ? this.to : this.from,
        isInView: false,
        animationId: null,
        hasStarted: false,
        intersectionObserver: null,
        velocity: 0,
        startTime: 0
        };
    },
    computed: {
        damping() {
        return 20 + 40 * (1 / this.duration);
        },
        stiffness() {
        return 100 * (1 / this.duration);
        }
    },

    watch: {
        from() {
        this.resetAnimation();
        },
        to() {
        this.resetAnimation();
        },
        direction() {
        this.resetAnimation();
        },
        startWhen(newVal) {
        if (newVal && this.isInView && !this.hasStarted) {
            this.startAnimation();
        }
        }
    },
    mounted() {
        this.updateDisplay();
        this.setupIntersectionObserver();
    },
    unmounted() {
        this.cleanup();
    },
    methods: {
        formatNumber(value) {
        const options = {
            useGrouping: !!this.separator,
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        };
        const formattedNumber = Intl.NumberFormat('en-US', options).format(Number(value.toFixed(0)));
        return this.separator ? formattedNumber.replace(/,/g, this.separator) : formattedNumber;
        },
        updateDisplay() {
        const element = this.$refs.elementRef;
        if (element) {
            element.textContent = this.formatNumber(this.currentValue);
        }
        },
        springAnimation(timestamp) {
        if (!this.startTime) this.startTime = timestamp;
        const target = this.direction === 'down' ? this.from : this.to;
        const current = this.currentValue;
        const displacement = target - current;
        const springForce = displacement * this.stiffness;
        const dampingForce = this.velocity * this.damping;
        const acceleration = springForce - dampingForce;
        this.velocity += acceleration * 0.016;
        this.currentValue += this.velocity * 0.016;
        this.updateDisplay();
        
        if (Math.abs(displacement) > 0.01 || Math.abs(this.velocity) > 0.01) {
            this.animationId = requestAnimationFrame(this.springAnimation);
        } else {
            this.currentValue = target;
            this.updateDisplay();
            this.animationId = null;
            
            if (this.onEnd) {
            this.onEnd();
            }
        }
        },
        startAnimation() {
        if (this.hasStarted || !this.isInView || !this.startWhen) return;
        this.hasStarted = true;
        if (this.onStart) {
            this.onStart();
        }
        setTimeout(() => {
            this.startTime = 0;
            this.velocity = 0;
            this.animationId = requestAnimationFrame(this.springAnimation);
        }, this.delay * 1000);
        },
        setupIntersectionObserver() {
        const element = this.$refs.elementRef;
        if (!element) return;
        this.intersectionObserver = new IntersectionObserver(
            ([entry]) => {
            if (entry.isIntersecting && !this.isInView) {
                this.isInView = true;
                this.startAnimation();
            }
            },
            {
            threshold: 0,
            rootMargin: '0px'
            }
        );
        this.intersectionObserver.observe(element);
        },
        cleanup() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        if (this.intersectionObserver) {
            this.intersectionObserver.disconnect();
            this.intersectionObserver = null;
        }
        },
        resetAnimation() {
        this.currentValue = this.direction === 'down' ? this.to : this.from;
        this.updateDisplay();
        this.hasStarted = false;
        }
    }
});
</script>