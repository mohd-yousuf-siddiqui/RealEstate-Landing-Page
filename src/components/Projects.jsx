import React from 'react'
import { projectsData } from '../assets/assets'
import { motion } from 'motion/react'

import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation } from 'swiper/modules'

import 'swiper/css'
import 'swiper/css/navigation'

const Projects = () => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -200 }}
      transition={{ duration: 1 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      className='container mx-auto py-4 pt-20 px-6 md:px-20 lg:px-32 my-20 w-full'
      id='Projects'
    >
      <h1 className='text-2xl sm:text-4xl font-bold mb-2 text-center'>
        Projects{' '}
        <span className='underline underline-offset-4 decoration-1 font-light'>
          Completed
        </span>
      </h1>

      <p className='text-center text-gray-500 mb-10 max-w-80 mx-auto'>
        Crafting Spaces, Building Legacies – Explore your Portfolio
      </p>

      <div className='relative'>
        <Swiper
          modules={[Navigation]}
          navigation
          loop
          className='projects-swiper'
          breakpoints={{
            // 📱 Mobile — ONE focused image only
            0: {
              slidesPerView: 1,
              centeredSlides: false,
              spaceBetween: 16,
            },

            // 📱➡️ Tablet (md) — center focus + small peek
            768: {
              slidesPerView: 1.7,
              centeredSlides: true,
              spaceBetween: 24,
            },

            // 💻 Laptop — center + ~75% side images
            1024: {
              slidesPerView: 2.3,
              centeredSlides: true,
              spaceBetween: 28,
            },

            // 🖥️ XL — 3 images fully visible
            1280: {
              slidesPerView: 3,
              centeredSlides: false,
              spaceBetween: 32,
            },
          }}
        >
          {projectsData.map((project, index) => (
            <SwiperSlide key={index}>
              <div className=''>
                <img
                  src={project.image}
                  alt={project.title}
                  className='w-full h-auto mb-14'
                />

                <div className='absolute left-0 right-0 bottom-5 flex justify-center'>
                  <div className='inline-block bg-white w-3/4 px-4 py-2 shadow-md'>
                    <h2 className='text-xl font-semibold text-gray-800'>
                      {project.title}
                    </h2>
                    <p className='text-gray-500 text-sm'>
                      {project.price}
                      <span className='px-1'>|</span>
                      {project.location}
                    </p>
                  </div>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </motion.div>
  )
}

export default Projects
