import { ChatBubbleLeftRightIcon, PhotoIcon, VideoCameraIcon, GlobeAltIcon } from '@heroicons/react/24/outline';

const features = [
  {
    name: 'Real-time Messaging',
    description: 'Chat with friends and groups instantly with our WebSocket-powered messaging system.',
    icon: ChatBubbleLeftRightIcon,
  },
  {
    name: 'Social Feed',
    description: 'Share photos, videos, and thoughts with your network through a personalized feed.',
    icon: PhotoIcon,
  },
  {
    name: 'Video Calls',
    description: 'Connect face-to-face with high-quality video and voice calling features.',
    icon: VideoCameraIcon,
  },
  {
    name: 'Global Discovery',
    description: 'Discover new content, trending topics, and connect with people worldwide.',
    icon: GlobeAltIcon,
  },
];

export function Features() {
  return (
    <div className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="lg:text-center">
          <h2 className="text-base text-primary-600 font-semibold tracking-wide uppercase">Features</h2>
          <p className="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            Everything you need to stay connected
          </p>
          <p className="mt-4 max-w-2xl text-xl text-gray-500 lg:mx-auto">
            SuperSocial combines the best features of messaging apps, social networks, and video platforms into one seamless experience.
          </p>
        </div>

        <div className="mt-10">
          <dl className="space-y-10 md:space-y-0 md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-10">
            {features.map((feature) => (
              <div key={feature.name} className="relative">
                <dt>
                  <div className="absolute flex items-center justify-center h-12 w-12 rounded-md bg-primary-500 text-white">
                    <feature.icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="ml-16 text-lg leading-6 font-medium text-gray-900">{feature.name}</p>
                </dt>
                <dd className="mt-2 ml-16 text-base text-gray-500">{feature.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}