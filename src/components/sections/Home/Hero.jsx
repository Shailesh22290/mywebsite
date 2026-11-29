import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Mail, Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../common/UI/Button';
import ProfileImage from './ProfileImage';
import CityScan from './CityScan/CityScan';

const rise = (delay) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay },
});

const Hero = () => (
  <section className="relative min-h-screen flex flex-col overflow-hidden">
    <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-2 sm:pb-6">
      <div className="flex flex-col lg:grid lg:grid-cols-[1fr_auto] lg:gap-12 items-center">
        <div className="text-center lg:text-left">
          <motion.h1 {...rise(0.15)} className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 dark:text-white mb-3 sm:mb-5">
            Hi, I&apos;m <span className="text-gradient">Shailesh K.</span>
          </motion.h1>

          <motion.p {...rise(0.3)} className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 mb-4">
            Master&apos;s Student in Data Science &amp; Engineering at Indian Institute of Science Education and Research (IISER) Bhopal, India
            <span className="block mt-2 text-base sm:text-lg text-blue-700 dark:text-blue-300 font-medium">
              JST LOTUS Fellow, CSIS, The University of Tokyo (on site in Tokyo from Jan 2027)
            </span>
          </motion.p>

          <motion.p {...rise(0.45)} className="text-[15px] sm:text-lg text-gray-600 dark:text-gray-400 mb-5 sm:mb-6 max-w-2xl mx-auto lg:mx-0">
            My research focuses on <b>Agentic GeoAI, Computer Vision, and Urban Perception</b>, alongside 3D vision, deep learning, and natural language processing. I&apos;m currently working on my Master&apos;s thesis in this space, building AI systems that understand and reason about cities and the environments people live in at{' '}
            <a
              href="https://geoai4cities.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              GeoAI4Cities Lab
            </a>{'.'}
          </motion.p>

          <motion.div {...rise(0.7)} className="flex flex-wrap gap-3 sm:gap-4 justify-center lg:justify-start">
            <Link to="/projects">
              <Button size="lg" className="flex items-center text-sm">
                View My Work
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/consultancy">
              <Button variant="secondary" size="lg" className="flex items-center text-sm gap-2">
                <Rocket className="h-5 w-5" />
                Start Your Project
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" size="lg" className="flex items-center text-sm">
                <Mail className="mr-2 h-5 w-5" />
                Get in Touch
              </Button>
            </Link>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="order-first lg:order-none mb-4 lg:mb-0"
        >
          <ProfileImage size="hero" />
        </motion.div>
      </div>
    </div>

    {/* The scan is the base of the hero: a live, segmented LiDAR street. */}
    <CityScan className="mt-auto h-56 sm:h-80 2xl:h-96" />
  </section>
);

export default Hero;
